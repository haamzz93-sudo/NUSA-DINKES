#!/usr/bin/env bash
# NUSA Sehati - Agen Chrome/Edge ASIK (macOS / MacBook & Linux)
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
echo "============================================================"
echo "  NUSA SEHATI - Agen Browser ASIK (macOS / MacBook)"
echo "  Silakan login dan isi CAPTCHA di jendela Chrome/Edge."
echo "  Mode default: Excel Agregat + Slide Awal (data terbaru)"
echo "  dari 69 kategori Tatalaksana agar cepat & ringan."
echo "  Tambahkan --full-scan jika ingin menarik semua halaman."
echo "============================================================"
echo ""
if ! command -v python3 >/dev/null 2>&1; then
  echo "[ERROR] python3 belum terpasang. Instal dari https://www.python.org/downloads/macos/ atau: brew install python"
  exit 1
fi
python3 "$DIR/nusa-backend/scripts/asik_web_helper.py" --api-url https://nusa.unsmadiun.id/api/v1 --max-pages 1 "$@"
echo ""
read -r -p "Tekan Enter untuk menutup jendela..." _
