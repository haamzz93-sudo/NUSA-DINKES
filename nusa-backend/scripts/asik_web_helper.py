import ctypes
import json
import os
import subprocess
import time
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATUS_FILE = os.path.join(BASE_DIR, "storage", "app", "asik_helper_status.json")
INBOX_DIR = os.path.join(BASE_DIR, "storage", "app", "asik_inbox")
PROFILE_DIR = os.path.join(BASE_DIR, "storage", "app", "asik_edge_profile")
CDP_PORT = 9229


def write_status(state: str, message: str, files=None):
    os.makedirs(os.path.dirname(STATUS_FILE), exist_ok=True)
    payload = {
        "state": state,
        "message": message,
        "files": files or [],
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    with open(STATUS_FILE, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)


def find_browser_exe():
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    ]
    for c in candidates:
        if os.path.exists(c):
            return c
    return None


def launch_visible_browser(exe_path: str):
    args = (
        f'--remote-debugging-port={CDP_PORT} '
        f'--user-data-dir="{PROFILE_DIR}" '
        f'--no-first-run --no-default-browser-check --new-window --start-maximized '
        f'"https://sehatindonesiaku.kemkes.go.id/laporan-ckg"'
    )
    # SW_SHOWNORMAL = 1 forces a real visible desktop window even if parent was hidden
    ctypes.windll.shell32.ShellExecuteW(None, "open", exe_path, args, None, 1)


def main():
    os.makedirs(INBOX_DIR, exist_ok=True)
    os.makedirs(PROFILE_DIR, exist_ok=True)
    write_status("STARTING", "Membuka jendela Microsoft Edge/Chrome ke sehatindonesiaku.kemkes.go.id/laporan-ckg...")

    exe = find_browser_exe()
    if not exe:
        write_status("ERROR", "Microsoft Edge / Google Chrome tidak ditemukan di komputer ini.")
        return

    try:
        launch_visible_browser(exe)
        time.sleep(3)

        with sync_playwright() as p:
            browser = None
            for _ in range(15):
                try:
                    browser = p.chromium.connect_over_cdp(f"http://127.0.0.1:{CDP_PORT}")
                    break
                except Exception:
                    time.sleep(1)

            if browser is None:
                write_status("ERROR", "Gagal terhubung ke jendela browser yang baru dibuka.")
                return

            context = browser.contexts[0]
            # Pick the most recent SehatIndonesiaku tab (or newest tab)
            page = None
            for pg in reversed(context.pages):
                if "sehatindonesiaku.kemkes.go.id" in pg.url.lower():
                    page = pg
                    break
            if page is None:
                page = context.pages[-1] if context.pages else context.new_page()
            if "/laporan-ckg" not in page.url.lower() and "/auth/login" not in page.url.lower():
                try:
                    page.goto("https://sehatindonesiaku.kemkes.go.id/laporan-ckg", wait_until="domcontentloaded", timeout=30000)
                except Exception:
                    pass
            try:
                page.bring_to_front()
            except Exception:
                pass

            deadline = time.time() + 180
            logged_in = False
            while time.time() < deadline:
                url = page.url.lower()
                if "/laporan-ckg" in url and "/auth/login" not in url:
                    try:
                        unduh_btn = page.get_by_role("button", name="Unduh").first
                        if unduh_btn.is_visible(timeout=2000):
                            logged_in = True
                            break
                    except Exception:
                        pass
                elif "/auth/login" in url:
                    write_status(
                        "WAITING_USER_LOGIN",
                        "Silakan masukkan Email, Kata sandi, dan CAPTCHA di jendela Edge/Chrome yang terbuka lalu klik Masuk.",
                    )
                else:
                    if "/auth/" not in url and "sehatindonesiaku.kemkes.go.id" in url:
                        write_status("NAVIGATING", "Login terdeteksi! Mengarahkan ke /laporan-ckg...")
                        page.goto("https://sehatindonesiaku.kemkes.go.id/laporan-ckg", wait_until="domcontentloaded", timeout=30000)
                time.sleep(2)

            if not logged_in:
                write_status("TIMEOUT", "Waktu tunggu login habis (3 menit). Silakan jalankan ulang Agen.")
                return

            write_status("DOWNLOADING", "Berhasil masuk /laporan-ckg. Mengunduh Klaster Dewasa & Klaster Lansia...")
            downloaded_files = []

            for klaster in ("Klaster Dewasa", "Klaster Lansia"):
                try:
                    page.get_by_role("button", name="Unduh").first.click()
                    page.wait_for_timeout(1200)

                    opt = page.get_by_text(klaster, exact=False).first
                    opt.click()
                    page.wait_for_timeout(500)

                    with page.expect_download(timeout=30000) as dl_info:
                        modal_btn = page.locator("div[role='dialog'] button:has-text('Unduh'), button:has-text('Download')").last
                        if modal_btn.is_visible(timeout=1500):
                            modal_btn.click()
                    download = dl_info.value
                    fname = download.suggested_filename or f"{klaster.replace(' ', '_')}.xlsx"
                    dest_path = os.path.join(INBOX_DIR, fname)
                    download.save_as(dest_path)
                    downloaded_files.append(fname)
                    page.wait_for_timeout(1000)
                except Exception as e:
                    write_status("DOWNLOAD_WARNING", f"Peringatan saat unduh {klaster}: {e}", downloaded_files)

            try:
                browser.close()
            except Exception:
                pass

            if downloaded_files:
                write_status("IMPORTING", f"Berhasil mengunduh {len(downloaded_files)} file. Mengimpor ke database NUSA Sehati...", downloaded_files)
                subprocess.run(["php", "artisan", "nusa:sync-asik"], cwd=BASE_DIR, check=False)
                write_status("COMPLETED", f"Selesai! {len(downloaded_files)} laporan terbaru berhasil diunduh & diimpor ke NUSA Sehati.", downloaded_files)
            else:
                write_status("ERROR", "Tidak ada file yang berhasil terunduh dari modal Laporan CKG.")
    except Exception as exc:
        write_status("ERROR", f"Terjadi kesalahan: {exc}")


if __name__ == "__main__":
    main()
