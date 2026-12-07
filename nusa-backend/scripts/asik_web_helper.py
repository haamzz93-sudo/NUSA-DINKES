import json
import os
import subprocess
import sys
import time
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATUS_FILE = os.path.join(BASE_DIR, "storage", "app", "asik_helper_status.json")
INBOX_DIR = os.path.join(BASE_DIR, "storage", "app", "asik_inbox")
PROFILE_DIR = os.path.join(BASE_DIR, "storage", "app", "asik_chrome_profile")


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


def main():
    os.makedirs(INBOX_DIR, exist_ok=True)
    os.makedirs(PROFILE_DIR, exist_ok=True)
    write_status("STARTING", "Membuka jendela browser Chrome ke sehatindonesiaku.kemkes.go.id/laporan-ckg...")

    try:
        with sync_playwright() as p:
            context = None
            for channel in ("msedge", "chrome"):
                try:
                    context = p.chromium.launch_persistent_context(
                        user_data_dir=PROFILE_DIR,
                        channel=channel,
                        headless=False,
                        accept_downloads=True,
                        args=["--start-maximized", "--new-window"],
                    )
                    break
                except Exception:
                    continue

            if context is None:
                write_status("ERROR", "Gagal membuka Chrome atau Microsoft Edge di komputer ini.")
                return

            page = context.pages[0] if context.pages else context.new_page()
            page.bring_to_front()
            page.goto("https://sehatindonesiaku.kemkes.go.id/laporan-ckg", wait_until="domcontentloaded", timeout=30000)

            deadline = time.time() + 180
            logged_in = False
            while time.time() < deadline:
                url = page.url.lower()
                if "/laporan-ckg" in url and "/auth/login" not in url:
                    # Wait briefly to see if Unduh button is visible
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
                        "Silakan masukkan Email, Kata sandi, dan CAPTCHA di jendela Chrome yang terbuka lalu klik Masuk.",
                    )
                else:
                    # User may be on /profile or dashboard after login; redirect to /laporan-ckg
                    if "/auth/" not in url and "sehatindonesiaku.kemkes.go.id" in url:
                        write_status("NAVIGATING", "Login terdeteksi! Mengarahkan ke /laporan-ckg...")
                        page.goto("https://sehatindonesiaku.kemkes.go.id/laporan-ckg", wait_until="domcontentloaded", timeout=30000)
                time.sleep(2)

            if not logged_in:
                write_status("TIMEOUT", "Waktu tunggu login habis (3 menit). Silakan jalankan ulang Agen Chrome.")
                context.close()
                return

            write_status("DOWNLOADING", "Berhasil masuk /laporan-ckg. Mengunduh Klaster Dewasa & Klaster Lansia...")
            downloaded_files = []

            for klaster in ("Klaster Dewasa", "Klaster Lansia"):
                try:
                    page.get_by_role("button", name="Unduh").first.click()
                    page.wait_for_timeout(1200)

                    # Click the klaster option / checkbox / download button inside the modal
                    opt = page.get_by_text(klaster, exact=False).first
                    opt.click()
                    page.wait_for_timeout(500)

                    with page.expect_download(timeout=30000) as dl_info:
                        # Some modals trigger download immediately or via modal Unduh button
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

            context.close()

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
