import base64
import io
import os
from typing import Any, Dict, List, Optional

import numpy as np
import torch
import torch.nn.functional as F
import torchxrayvision as xrv
from fastapi import FastAPI, HTTPException
from PIL import Image
from pydantic import BaseModel

app = FastAPI(title="NUSA Sehati CNN Grad-CAM Service", version="1.0.0")

# Load pretrained DenseNet121 medical chest X-ray model once at startup
os.environ.setdefault("TORCH_HOME", "/root/.cache/torch")
_model = xrv.models.DenseNet(weights="densenet121-res224-all")
_model.eval()
_pathologies: List[str] = list(_model.pathologies)

# Pathologies most relevant to pulmonary TB screening
_TB_RELEVANT = [
    "Infiltration",
    "Lung Opacity",
    "Consolidation",
    "Effusion",
    "Fibrosis",
    "Nodule",
    "Pneumonia",
    "Lung Lesion",
]


class AnalyzeRequest(BaseModel):
    image_base64: str
    image_mime: Optional[str] = "image/jpeg"


def _preprocess_xray(raw_bytes: bytes) -> torch.Tensor:
    """Convert raw image bytes to a (1, 1, 224, 224) tensor scaled to [-1024, 1024]."""
    img = Image.open(io.BytesIO(raw_bytes)).convert("L")
    img_resized = img.resize((224, 224), Image.Resampling.BILINEAR)
    arr = np.asarray(img_resized, dtype=np.float32)
    # xrv.datasets.normalize scales [0, 255] -> [-1024, 1024]
    arr = xrv.datasets.normalize(arr, 255)
    tensor = torch.from_numpy(arr).unsqueeze(0).unsqueeze(0)
    return tensor


def _jet_rgba(cam: np.ndarray, threshold: float = 0.22) -> Image.Image:
    """Map a normalized [0, 1] 2D Grad-CAM array to a transparent RGBA heatmap image."""
    h, w = cam.shape
    rgba = np.zeros((h, w, 4), dtype=np.uint8)

    # Smooth jet-like color ramp: green/cyan -> yellow -> red
    r = np.clip(1.5 - np.abs(4.0 * cam - 3.0), 0.0, 1.0)
    g = np.clip(1.5 - np.abs(4.0 * cam - 2.0), 0.0, 1.0)
    b = np.clip(1.5 - np.abs(4.0 * cam - 1.0), 0.0, 1.0)

    alpha = np.where(cam >= threshold, np.clip((cam - threshold) / (1.0 - threshold), 0.0, 1.0) * 195.0, 0.0)

    rgba[..., 0] = (r * 255).astype(np.uint8)
    rgba[..., 1] = (g * 255).astype(np.uint8)
    rgba[..., 2] = (b * 255).astype(np.uint8)
    rgba[..., 3] = alpha.astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def _compute_gradcam(tensor: torch.Tensor) -> Dict[str, Any]:
    """Run deterministic forward + backward Grad-CAM on the final DenseNet conv block."""
    activations: List[torch.Tensor] = []
    gradients: List[torch.Tensor] = []

    target_layer = _model.features[-1]

    def fwd_hook(_module, _inp, output):
        activations.append(output)

    def bwd_hook(_module, _grad_in, grad_out):
        gradients.append(grad_out[0])

    h_fwd = target_layer.register_forward_hook(fwd_hook)
    h_bwd = target_layer.register_full_backward_hook(bwd_hook)

    try:
        _model.zero_grad(set_to_none=True)
        inp = tensor.clone().requires_grad_(True)
        preds = _model(inp)[0]  # shape: (num_pathologies,)

        scores: Dict[str, float] = {}
        for idx, name in enumerate(_pathologies):
            scores[name] = round(float(preds[idx].detach().item()) * 100.0, 1)

        # Pick the highest-scoring TB-relevant pathology as the Grad-CAM target
        relevant_indices = [
            _pathologies.index(p) for p in _TB_RELEVANT if p in _pathologies
        ]
        if relevant_indices:
            target_idx = max(relevant_indices, key=lambda i: float(preds[i].detach().item()))
        else:
            target_idx = int(torch.argmax(preds).item())

        target_name = _pathologies[target_idx]
        preds[target_idx].backward()

        act = activations[0][0]  # (C, H, W)
        grad = gradients[0][0]   # (C, H, W)
        weights = torch.mean(grad, dim=(1, 2))  # (C,)

        cam = torch.zeros(act.shape[1:], dtype=torch.float32)
        for c, w in enumerate(weights):
            cam += w * act[c]
        cam = F.relu(cam)
        cam_np = cam.detach().cpu().numpy()

        max_val = float(np.max(cam_np))
        if max_val > 1e-8:
            cam_np = cam_np / max_val
        else:
            cam_np = np.zeros_like(cam_np)

        # Upsample 7x7 Grad-CAM to 224x224 smoothly
        cam_img = Image.fromarray((cam_np * 255).astype(np.uint8), mode="L").resize(
            (224, 224), Image.Resampling.BICUBIC
        )
        cam_224 = np.asarray(cam_img, dtype=np.float32) / 255.0

        overlay_img = _jet_rgba(cam_224, threshold=0.22)
        buf = io.BytesIO()
        overlay_img.save(buf, format="PNG")
        overlay_b64 = base64.b64encode(buf.getvalue()).decode("ascii")

        # Extract deterministic peak coordinates (percentage 0-100) for metadata
        py, px = np.unravel_index(np.argmax(cam_224), cam_224.shape)
        peak_x = int(round((px / 224.0) * 100.0))
        peak_y = int(round((py / 224.0) * 100.0))

        top_relevant = {
            k: scores[k] for k in _TB_RELEVANT if k in scores
        }
        sorted_top = dict(
            sorted(top_relevant.items(), key=lambda kv: kv[1], reverse=True)[:5]
        )
        tb_composite = round(
            max(
                scores.get("Infiltration", 0.0),
                scores.get("Lung Opacity", 0.0),
                scores.get("Consolidation", 0.0),
            ),
            1,
        )

        return {
            "model": "DenseNet121 (torchxrayvision)",
            "target_pathology": target_name,
            "cnn_tb_score": tb_composite,
            "top_findings": sorted_top,
            "gradcam_overlay_base64": overlay_b64,
            "heatmap_zones": [
                {
                    "x": peak_x,
                    "y": peak_y,
                    "radius": 24,
                    "severity": "aktif" if tb_composite >= 50 else "suspek",
                    "label": f"Grad-CAM CNN: {target_name} ({scores.get(target_name, 0)}%)",
                }
            ],
        }
    finally:
        h_fwd.remove()
        h_bwd.remove()


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "model": "densenet121-res224-all",
        "gradcam": True,
    }


@app.post("/analyze")
def analyze(req: AnalyzeRequest) -> Dict[str, Any]:
    try:
        raw = base64.b64decode(req.image_base64, validate=False)
        if len(raw) < 100:
            raise ValueError("Image data too small")
        tensor = _preprocess_xray(raw)
        return _compute_gradcam(tensor)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"CNN Grad-CAM error: {exc}") from exc
