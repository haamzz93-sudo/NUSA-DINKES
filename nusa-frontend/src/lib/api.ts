import { notifyIsland } from "./island";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

export async function fetchApi<T>(path: string, options?: RequestInit): Promise<T | null> {
  try {
    const token = typeof window !== "undefined" ? localStorage.getItem("nusa_token") : null;
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options?.headers || {}),
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchApiWithStatus<T>(
  path: string,
  options?: RequestInit
): Promise<{ ok: boolean; status: number; data: T | null }> {
  try {
    const token = typeof window !== "undefined" ? localStorage.getItem("nusa_token") : null;
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options?.headers || {}),
      },
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    const method = (options?.method || "GET").toUpperCase();
    if (!res.ok && method !== "GET") {
      const msg =
        (data && typeof data === "object" && "message" in data && typeof data.message === "string"
          ? data.message
          : null) || `Permintaan gagal (HTTP ${res.status})`;
      notifyIsland({
        status: "error",
        title: "Aksi Gagal",
        message: msg,
        important: true,
      });
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    const method = (options?.method || "GET").toUpperCase();
    if (method !== "GET") {
      notifyIsland({
        status: "error",
        title: "Koneksi Gagal",
        message: "Server tidak merespons. Periksa koneksi jaringan.",
        important: true,
      });
    }
    return { ok: false, status: 0, data: null };
  }
}
