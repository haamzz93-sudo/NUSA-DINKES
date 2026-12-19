export type IslandStatus = "loading" | "success" | "error" | "info";

export interface IslandNoticePayload {
  status: IslandStatus;
  message: string;
  title?: string;
  important?: boolean;
  durationMs?: number;
  href?: string;
}

export interface IslandFeedItem {
  id: string;
  status: Exclude<IslandStatus, "loading">;
  title: string;
  message: string;
  href?: string;
  createdAt: string;
  read: boolean;
}

const FEED_STORAGE_PREFIX = "nusa_island_notifications";
export const COOKIE_CONSENT_KEY = "nusa_cookie_consent";

function getFeedStorageKey(): string {
  if (typeof window === "undefined") return FEED_STORAGE_PREFIX;
  try {
    const rawUser = localStorage.getItem("nusa_user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser) as { id?: number; email?: string };
      if (parsed?.id) return `${FEED_STORAGE_PREFIX}_u_${parsed.id}`;
      if (parsed?.email) return `${FEED_STORAGE_PREFIX}_${parsed.email}`;
    }
  } catch {
    // ignore
  }
  return `${FEED_STORAGE_PREFIX}_guest`;
}

export function readIslandFeed(): IslandFeedItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getFeedStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeIslandFeed(items: IslandFeedItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getFeedStorageKey(), JSON.stringify(items.slice(0, 25)));
    window.dispatchEvent(new CustomEvent("nusa-island-feed"));
  } catch {
    // ignore storage quota errors
  }
}

export function markAllIslandRead() {
  const next = readIslandFeed().map((item) => ({ ...item, read: true }));
  writeIslandFeed(next);
}

export function clearIslandFeed() {
  writeIslandFeed([]);
}

export function notifyIsland(payload: IslandNoticePayload) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new CustomEvent("nusa-island-notify", { detail: payload }));

  const shouldPersist =
    payload.status !== "loading" && (payload.important === true || payload.status === "error");

  if (!shouldPersist) return;

  const existing = readIslandFeed();
  const now = Date.now();
  const duplicate = existing.find(
    (item) =>
      item.message === payload.message &&
      now - new Date(item.createdAt).getTime() < 8000
  );
  if (duplicate) return;

  const item: IslandFeedItem = {
    id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
    status: payload.status as Exclude<IslandStatus, "loading">,
    title:
      payload.title ||
      (payload.status === "error"
        ? "Gagal Memproses"
        : payload.status === "success"
        ? "Berhasil"
        : "Info Sistem"),
    message: payload.message,
    href: payload.href,
    createdAt: new Date().toISOString(),
    read: false,
  };

  writeIslandFeed([item, ...existing]);
}

export function saveCookieConsent(choice: "all" | "essential") {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    document.cookie = `${COOKIE_CONSENT_KEY}=${choice}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // ignore
  }
  notifyIsland({
    status: "success",
    title: "Preferensi Cookie",
    message:
      choice === "all"
        ? "Cookie sesi & preferensi aktif"
        : "Hanya cookie esensial aktif",
    important: false,
    durationMs: 3200,
  });
}
