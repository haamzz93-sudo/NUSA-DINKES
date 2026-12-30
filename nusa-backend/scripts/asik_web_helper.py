import argparse
import json
import os
import platform
import shutil
import signal
import subprocess
import time
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright

IS_WINDOWS = platform.system() == "Windows"
IS_MAC = platform.system() == "Darwin"

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATUS_FILE = os.path.join(BASE_DIR, "storage", "app", "asik_helper_status.json")
INBOX_DIR = os.path.join(BASE_DIR, "storage", "app", "asik_inbox")
PROFILE_DIR = os.path.join(BASE_DIR, "storage", "app", "asik_edge_profile")
CDP_PORT = 9229


_PARSER = argparse.ArgumentParser(add_help=False)
_PARSER.add_argument("--api-url", default=os.environ.get("NUSA_API_URL", ""))
_PARSER.add_argument("--email", default=os.environ.get("NUSA_API_EMAIL", "admin@dinkes.madiun.go.id"))
_PARSER.add_argument("--password", default=os.environ.get("NUSA_API_PASSWORD", "password123"))
_PARSER.add_argument("--max-pages", type=int, default=int(os.environ.get("NUSA_ASIK_MAX_PAGES", "1")))
_PARSER.add_argument("--full-scan", action="store_true")
_CLI_ARGS, _ = _PARSER.parse_known_args()
if _CLI_ARGS.full_scan:
    _CLI_ARGS.max_pages = 150
_CLI_ARGS.max_pages = max(1, _CLI_ARGS.max_pages)
_REMOTE_TOKEN = None
_LAST_REMOTE_STATUS_AT = 0.0
_LAST_REMOTE_STATE = None


def get_remote_token(api_url: str, email: str, password: str) -> str:
    global _REMOTE_TOKEN
    if _REMOTE_TOKEN:
        return _REMOTE_TOKEN
    import requests
    login_resp = requests.post(
        f"{api_url}/auth/login",
        json={"email": email, "password": password},
        timeout=15,
    )
    login_resp.raise_for_status()
    tok = login_resp.json().get("token")
    if not tok:
        raise RuntimeError("Token login tidak ditemukan dari server VPS.")
    _REMOTE_TOKEN = tok
    return tok


def write_status(state: str, message: str, files=None):
    global _LAST_REMOTE_STATUS_AT, _LAST_REMOTE_STATE
    os.makedirs(os.path.dirname(STATUS_FILE), exist_ok=True)
    payload = {
        "state": state,
        "message": message,
        "files": files or [],
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    with open(STATUS_FILE, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
    print(f"[{state}] {message}", flush=True)

    api_url = (_CLI_ARGS.api_url or "").rstrip("/")
    now_ts = time.time()
    if api_url and (state != _LAST_REMOTE_STATE or (now_ts - _LAST_REMOTE_STATUS_AT) >= 4.0):
        _LAST_REMOTE_STATE = state
        _LAST_REMOTE_STATUS_AT = now_ts
        try:
            import requests
            tok = get_remote_token(api_url, _CLI_ARGS.email, _CLI_ARGS.password)
            requests.post(
                f"{api_url}/import/asik-helper-status",
                headers={"Authorization": f"Bearer {tok}", "Accept": "application/json"},
                json={"state": state, "message": message, "files": files or []},
                timeout=3,
            )
        except Exception:
            pass


def push_to_remote_api(api_url: str, email: str, password: str, xlsx_paths: list, tatalaksana_path: str | None):
    import requests
    print(f"[VPS SYNC] Login ke {api_url} sebagai {email}...")
    token = get_remote_token(api_url, email, password)
    headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}

    for xp in xlsx_paths:
        if os.path.isfile(xp):
            print(f"[VPS SYNC] Mengunggah Excel {os.path.basename(xp)}...")
            with open(xp, "rb") as fh:
                r = requests.post(
                    f"{api_url}/import/asik-excel",
                    headers=headers,
                    files={"file": (os.path.basename(xp), fh, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
                    timeout=60,
                )
            print(f"[VPS SYNC] Excel {os.path.basename(xp)} -> HTTP {r.status_code}")

    if tatalaksana_path and os.path.isfile(tatalaksana_path):
        print(f"[VPS SYNC] Mengunggah data Tatalaksana ({os.path.basename(tatalaksana_path)})...")
        with open(tatalaksana_path, "rb") as fh:
            r = requests.post(
                f"{api_url}/import/tatalaksana-json",
                headers=headers,
                files={"file": (os.path.basename(tatalaksana_path), fh, "application/json")},
                timeout=180,
            )
        print(f"[VPS SYNC] Tatalaksana -> HTTP {r.status_code}: {r.text[:200]}")


def find_browser_exe():
    if IS_WINDOWS:
        candidates = [
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        ]
    elif IS_MAC:
        candidates = [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
        ]
    else:
        candidates = [
            shutil.which("google-chrome") or "",
            shutil.which("chromium-browser") or "",
            shutil.which("chromium") or "",
            shutil.which("microsoft-edge") or "",
        ]
    for c in candidates:
        if c and os.path.exists(c):
            return c
    return None


def launch_visible_browser(exe_path: str):
    url = "https://sehatindonesiaku.kemkes.go.id/laporan-ckg"
    if IS_WINDOWS:
        import ctypes
        args = (
            f'--remote-debugging-port={CDP_PORT} '
            f'--user-data-dir="{PROFILE_DIR}" '
            f'--no-first-run --no-default-browser-check --new-window --start-maximized '
            f'"{url}"'
        )
        # SW_SHOWNORMAL = 1 forces a real visible desktop window even if parent was hidden
        ctypes.windll.shell32.ShellExecuteW(None, "open", exe_path, args, None, 1)
    else:
        cmd = [
            exe_path,
            f"--remote-debugging-port={CDP_PORT}",
            f"--user-data-dir={PROFILE_DIR}",
            "--no-first-run",
            "--no-default-browser-check",
            "--new-window",
            url,
        ]
        subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def scrape_tatalaksana_rows(page, max_pages_per_tab: int = 1):
    """Scrape individual patient rows from /ckg-tatalaksana/daftar-list using the logged-in Edge session."""
    all_rows = []
    seen_keys = set()
    debug_lines = []

    def log_dbg(msg: str):
        debug_lines.append(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}")

    page.goto(
        "https://sehatindonesiaku.kemkes.go.id/ckg-tatalaksana/daftar-list",
        wait_until="domcontentloaded",
        timeout=30000,
    )
    try:
        page.get_by_text("Tampilkan pencarian", exact=True).last.wait_for(state="visible", timeout=15000)
    except Exception:
        page.wait_for_timeout(4000)
    log_dbg(f"Opened {page.url}")

    def dismiss_warning_modal():
        import re
        for _ in range(3):
            clicked = False
            try:
                ok_btn = page.locator("button, [role='button'], div, span").filter(has_text=re.compile(r"^\s*(ok|oke)\s*$", re.IGNORECASE)).last
                if ok_btn.is_visible(timeout=350):
                    ok_btn.click(force=True)
                    clicked = True
            except Exception:
                pass
            if not clicked:
                try:
                    clicked = page.evaluate("""() => {
                        const els = Array.from(document.querySelectorAll('button, [role="button"], div, span, a'));
                        for (let i = els.length - 1; i >= 0; i--) {
                            const el = els[i];
                            const txt = (el.innerText || '').trim().toLowerCase();
                            if ((txt === 'ok' || txt === 'oke') && el.offsetParent !== null) {
                                el.click();
                                return true;
                            }
                        }
                        return false;
                    }""")
                except Exception:
                    clicked = False
            if clicked:
                page.wait_for_timeout(400)
            else:
                break

    def wait_for_table_settle():
        dismiss_warning_modal()
        try:
            page.wait_for_function(
                "() => document.body.innerText.includes('Lihat Detail') || document.body.innerText.includes('Belum ada data') || document.body.innerText.includes('Gagal memuat data')",
                timeout=6000,
            )
        except Exception:
            page.wait_for_timeout(800)
        dismiss_warning_modal()

    def extract_current_table(status_label: str, fallback_category: str):
        js_rows = page.evaluate(
            """() => {
                const trs = Array.from(document.querySelectorAll('table tr'));
                return trs.map(tr => {
                    if (tr.querySelector('th')) return null;
                    const tds = Array.from(tr.querySelectorAll('td'));
                    if (tds.length < 6) return null;
                    const nik = (tds[0]?.innerText || '').trim();
                    const name = (tds[1]?.innerText || '').trim();
                    const birthRaw = (tds[2]?.innerText || '').trim();
                    const genderHtml = (tds[3]?.innerHTML || '').toLowerCase();
                    const genderText = (tds[3]?.innerText || '').trim().toLowerCase();
                    let gender = 'Laki-laki';
                    if (
                        genderText.includes('perempuan') ||
                        genderText === 'p' ||
                        genderHtml.includes('women') ||
                        genderHtml.includes('female') ||
                        genderHtml.includes('venus') ||
                        genderHtml.includes('ec4899') ||
                        genderHtml.includes('f43f5e') ||
                        genderHtml.includes('pink') ||
                        genderHtml.includes('rose')
                    ) {
                        gender = 'Perempuan';
                    }
                    const lastServiceRaw = (tds[4]?.innerText || '').trim();
                    const examResult = (tds[5]?.innerText || '').trim();
                    return { nik, name, birthRaw, gender, lastServiceRaw, examResult };
                }).filter(Boolean);
            }"""
        )
        added = 0
        for r in js_rows or []:
            name = (r.get("name") or "").strip()
            if not name:
                continue
            exam_res = (r.get("examResult") or fallback_category or "Skrining CKG").strip()
            key = f"{name.upper()}|{r.get('birthRaw', '')}|{exam_res.lower()}|{status_label}"
            if key in seen_keys:
                continue
            seen_keys.add(key)
            all_rows.append(
                {
                    "nik": (r.get("nik") or "Belum diketahui").strip(),
                    "name": name,
                    "birth_date_raw": (r.get("birthRaw") or "").strip(),
                    "gender": r.get("gender") or "Laki-laki",
                    "last_service_date_raw": (r.get("lastServiceRaw") or "").strip(),
                    "exam_result": exam_res,
                    "status": status_label,
                }
            )
            added += 1
        log_dbg(f"Extracted {added} rows (tab={status_label}, cat={fallback_category})")
        return added

    page_size_state = {"bumped": False}

    def collect_paginated(status_label: str, fallback_category: str):
        # Reset pagination back to page 1 if a previous tab/category left it on page > 1
        try:
            not_page_one = page.evaluate(
                """() => {
                    const m = document.body.innerText.match(/(\\d+)-(\\d+)\\s+dari\\s+(\\d+)/i);
                    return m ? parseInt(m[1], 10) > 1 : false;
                }"""
            )
            if not_page_one:
                p1_btn = page.locator("button:text-is('1'), a:text-is('1')").last
                if p1_btn.is_visible(timeout=800):
                    p1_btn.click()
                    page.wait_for_timeout(600)
                    wait_for_table_settle()
        except Exception:
            pass

        # Fast-skip if page already shows 'Belum ada data'
        try:
            if page.evaluate("() => document.body.innerText.includes('Belum ada data') && !document.body.innerText.includes('Lihat Detail')"):
                return
        except Exception:
            pass

        # Bump page size from 10 to 20 once for 2x faster pagination
        if not page_size_state["bumped"]:
            try:
                sz_trigger = page.get_by_text("10", exact=True).last
                if sz_trigger.is_visible(timeout=500):
                    sz_trigger.click()
                    page.wait_for_timeout(300)
                    opt_20 = page.get_by_text("20", exact=True).last
                    if opt_20.is_visible(timeout=600):
                        opt_20.click()
                        page.wait_for_timeout(900)
                        wait_for_table_settle()
                        page_size_state["bumped"] = True
            except Exception:
                pass

        for page_idx in range(max_pages_per_tab):
            added = extract_current_table(status_label, fallback_category)
            if added == 0 and page_idx == 0:
                break
            # Check if pagination summary already reached end (e.g., "1-20 dari 20" or "281-284 dari 284")
            try:
                at_end = page.evaluate(
                    """() => {
                        const m = document.body.innerText.match(/(\\d+)-(\\d+)\\s+dari\\s+(\\d+)/i);
                        if (!m) return false;
                        return parseInt(m[2], 10) >= parseInt(m[3], 10);
                    }"""
                )
                if at_end:
                    break
            except Exception:
                pass
            try:
                next_btn = page.locator("button:has-text('>'), a:has-text('>'), div:text-is('>')").last
                if not next_btn.is_visible(timeout=600) or next_btn.is_disabled():
                    break
                next_btn.click()
                page.wait_for_timeout(650)
                wait_for_table_settle()
            except Exception:
                break

    def click_search():
        search_btn = page.get_by_text("Tampilkan pencarian", exact=True).last
        if search_btn.is_visible(timeout=2000):
            search_btn.click()
            page.wait_for_timeout(600)
            wait_for_table_settle()
            return True
        return False

    def scrape_both_tabs(cat_label: str):
        # Tab 1: Belum Pencatatan Tatalaksana
        try:
            belum_tab = page.locator(":text('Belum Pencatatan Tatalaksana')").first
            if belum_tab.is_visible(timeout=1000):
                tab_txt = (belum_tab.inner_text() or "").strip()
                if not (tab_txt.endswith(" 0") or tab_txt.endswith("\n0")):
                    belum_tab.click()
                    page.wait_for_timeout(400)
                    wait_for_table_settle()
                    collect_paginated("belum", cat_label)
            else:
                collect_paginated("belum", cat_label)
        except Exception:
            collect_paginated("belum", cat_label)

        # Tab 2: Selesai Pencatatan Tatalaksana
        try:
            selesai_tab = page.locator(":text('Selesai Pencatatan Tatalaksana')").first
            if selesai_tab.is_visible(timeout=1000):
                tab_txt = (selesai_tab.inner_text() or "").strip()
                if not (tab_txt.endswith(" 0") or tab_txt.endswith("\n0")):
                    selesai_tab.click()
                    page.wait_for_timeout(400)
                    wait_for_table_settle()
                    collect_paginated("selesai", cat_label)
        except Exception:
            pass

    # 1. Try native <select> first, else custom dropdowns (e.g. clicking 'Anemia' box)
    used_custom = False
    try:
        selects = page.locator("select")
        if selects.count() >= 2:
            opts = [o.strip() for o in selects.nth(1).locator("option").all_inner_texts() if o.strip()]
            log_dbg(f"Native select opts: {opts}")
            for cat in opts[:8]:
                if "pilih" in cat.lower():
                    continue
                selects.nth(1).select_option(label=cat)
                page.wait_for_timeout(400)
                if click_search():
                    scrape_both_tabs(cat)
        else:
            used_custom = True
    except Exception as e:
        log_dbg(f"Native select error: {e}")
        used_custom = True

    if used_custom:
        # Step A: Select 'Tahun program' -> '2026'
        try:
            tahun_trigger = page.get_by_text("Tahun program", exact=True).first
            if tahun_trigger.is_visible(timeout=2000):
                tahun_trigger.click()
                page.wait_for_timeout(500)
                opt_2026 = page.get_by_text("2026", exact=True).last
                if opt_2026.is_visible(timeout=1500):
                    opt_2026.click()
                    page.wait_for_timeout(400)
                    log_dbg("Selected Tahun program = 2026")
        except Exception as te:
            log_dbg(f"Tahun program select err: {te}")

        # Full deduplicated list of screening categories from SehatIndonesiaku /ckg-tatalaksana/daftar-list
        all_categories = [
            "Anemia",
            "Calon Pengantin",
            "Faktor Risiko Hepatitis",
            "Faktor Risiko TB - Layanan Nakes",
            "Faktor Risiko TB - Mandiri",
            "Fibrosis/Sirosis Hati",
            "Frambusia",
            "Frambusia Anak Sekolah",
            "Gangguan Fungsional Lansia",
            "Gigi",
            "Gigi Anak",
            "Gizi",
            "Gizi (IMT)",
            "Gula Darah Anak",
            "Gula Darah Dewasa Lansia",
            "Gula Darah Remaja",
            "Hasil Perilaku Merokok",
            "Hasil Skrining Telinga dan Mata",
            "Hepatitis",
            "Hepatitis B Anak",
            "Imunisasi HPV",
            "Jantung",
            "Jaringan Periodontal",
            "Kanker Leher Rahim",
            "Kanker Leher Rahim HPV-DNA",
            "Kanker Paru",
            "Kanker Payudara",
            "Kebugaran Jasmani",
            "Kesehatan Jiwa",
            "Kesehatan Jiwa 1",
            "Kesehatan Jiwa 2",
            "Kesehatan Jiwa Dewasa",
            "Kesehatan Reproduksi",
            "Kolesterol",
            "Kusta",
            "Kusta Anak Sekolah",
            "Lanjutan Gejala Depresi",
            "Malaria",
            "Pemeriksaan Bayi Kuning",
            "Pemeriksaan Hepatitis",
            "Pemeriksaan HIV",
            "Pemeriksaan Jantung Bawaan",
            "Pemeriksaan Kanker Usus",
            "Pemeriksaan Lanjutan Malnutrisi",
            "Pemeriksaan Lanjutan Mobilitas",
            "Pemeriksaan Sifilis",
            "Pemeriksaan TB",
            "Penilaian Warna Kulit dan Warna Tinja",
            "Penyakit Paru Obstruktif Kronis (PPOK)",
            "Perilaku Merokok",
            "Perkembangan",
            "Perkembangan Lanjutan (GPPH)",
            "Perkembangan Lanjutan (KMPE)",
            "Pertumbuhan",
            "Riwayat Imunisasi Hepatitis B",
            "Riwayat Imunisasi Tetanus(Status T)",
            "Skabies",
            "Skrining Berat Lahir",
            "Skrining Fungsi Ginjal",
            "Skrining Perkembangan Lanjutan",
            "Skrining SHK, G6PD, HAK",
            "Status Imunisasi Rutin Balita",
            "Talasemia",
            "Tekanan Darah Anak dan Remaja",
            "Tekanan Darah Dewasa Lansia",
            "Telinga dan Mata",
            "Tes Konfirmasi Pemeriksaan SHK, G6PD, HAK",
            "Tindak Lanjut Penurunan Kognitif",
            "Tingkat Aktivitas Fisik",
        ]
        current_cat = "Kelompok skrining"
        total_cats = len(all_categories)
        for idx, target_cat in enumerate(all_categories, start=1):
            try:
                dismiss_warning_modal()
                write_status(
                    "SCRAPING_INDIVIDU",
                    f"Menarik Tatalaksana ({idx}/{total_cats}): {target_cat} ({len(all_rows)} pasien terkumpul)...",
                )
                trigger = page.get_by_text(current_cat, exact=True).first
                if not trigger.is_visible(timeout=1000):
                    log_dbg(f"Custom dropdown trigger not found (current={current_cat})")
                    break
                trigger.click()
                page.wait_for_timeout(450)

                # Use the 'Cari kelompok skrining' search input inside dropdown if visible
                search_inp = page.locator("input[placeholder*='Cari kelompok skrining']").first
                if search_inp.is_visible(timeout=900):
                    search_inp.fill(target_cat)
                    page.wait_for_timeout(350)

                opt = page.get_by_text(target_cat, exact=True).last
                if opt.is_visible(timeout=900):
                    opt.click()
                    current_cat = target_cat
                    page.wait_for_timeout(400)
                    if click_search():
                        scrape_both_tabs(target_cat)
                else:
                    page.keyboard.press("Escape")
                    page.wait_for_timeout(200)
            except Exception as ce:
                log_dbg(f"Custom cat {target_cat} err: {ce}")
                try:
                    page.keyboard.press("Escape")
                except Exception:
                    pass

    try:
        dbg_path = os.path.join(BASE_DIR, "storage", "app", "asik_tatalaksana_debug.log")
        with open(dbg_path, "w", encoding="utf-8") as df:
            df.write("\n".join(debug_lines) + f"\nTotal scraped: {len(all_rows)}\n")
    except Exception:
        pass

    return all_rows


def main():
    os.makedirs(INBOX_DIR, exist_ok=True)
    os.makedirs(PROFILE_DIR, exist_ok=True)

    # Ensure only one asik_web_helper instance runs at a time (Windows & macOS/Linux)
    pid_file = os.path.join(BASE_DIR, "storage", "app", "asik_helper.pid")
    if os.path.exists(pid_file):
        try:
            old_pid = int(open(pid_file, "r", encoding="utf-8").read().strip() or "0")
            if old_pid and old_pid != os.getpid():
                if IS_WINDOWS:
                    subprocess.run(["taskkill", "/F", "/PID", str(old_pid)], capture_output=True)
                else:
                    os.kill(old_pid, signal.SIGTERM)
        except Exception:
            pass
    try:
        with open(pid_file, "w", encoding="utf-8") as pf:
            pf.write(str(os.getpid()))
    except Exception:
        pass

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

            def pick_best_page():
                # 1. Prefer any tab already logged in on sehatindonesiaku (not /auth/)
                for pg in context.pages:
                    u = (pg.url or "").lower()
                    if "sehatindonesiaku.kemkes.go.id" in u and "/auth/" not in u:
                        return pg
                # 2. Otherwise any sehatindonesiaku tab
                for pg in reversed(context.pages):
                    u = (pg.url or "").lower()
                    if "sehatindonesiaku.kemkes.go.id" in u:
                        return pg
                return context.pages[-1] if context.pages else context.new_page()

            page = pick_best_page()
            try:
                page.bring_to_front()
            except Exception:
                pass

            deadline = time.time() + 180
            logged_in = False
            while time.time() < deadline:
                page = pick_best_page()
                url = (page.url or "").lower()
                if "/laporan-ckg" in url and "/auth/" not in url:
                    try:
                        unduh_btn = page.get_by_role("button", name="Unduh").first
                        modal_open = page.locator(".modal-content").first
                        if unduh_btn.is_visible(timeout=1500) or modal_open.is_visible(timeout=500):
                            logged_in = True
                            break
                    except Exception:
                        pass
                elif "/auth/" in url:
                    write_status(
                        "WAITING_USER_LOGIN",
                        "Silakan masukkan Email, Kata sandi, dan CAPTCHA di jendela Edge/Chrome yang terbuka lalu klik Masuk.",
                    )
                elif "sehatindonesiaku.kemkes.go.id" in url:
                    write_status("NAVIGATING", "Login terdeteksi! Mengarahkan ke /laporan-ckg...")
                    try:
                        page.bring_to_front()
                        page.goto("https://sehatindonesiaku.kemkes.go.id/laporan-ckg", wait_until="domcontentloaded", timeout=30000)
                    except Exception:
                        pass
                time.sleep(2)

            if not logged_in:
                write_status("TIMEOUT", "Waktu tunggu login habis (3 menit). Silakan jalankan ulang Agen.")
                return

            write_status("DOWNLOADING", "Berhasil masuk /laporan-ckg. Mengunduh Klaster Dewasa & Klaster Lansia...")
            downloaded_files = []
            downloaded_xlsx_paths = []

            if not page.locator(".modal-content").first.is_visible(timeout=1500):
                page.get_by_role("button", name="Unduh").first.click()
                page.locator(".modal-content").first.wait_for(state="visible", timeout=10000)

            for klaster in ("Klaster Dewasa", "Klaster Lansia"):
                try:
                    row_btn = page.locator(f".modal-content :text-is('{klaster}')").locator("xpath=..//button").first
                    with page.expect_download(timeout=30000) as dl_info:
                        row_btn.click()
                    download = dl_info.value
                    fname = download.suggested_filename or f"{klaster.replace(' ', '_')}.xlsx"
                    dest_path = os.path.join(INBOX_DIR, fname)
                    download.save_as(dest_path)
                    downloaded_files.append(fname)
                    downloaded_xlsx_paths.append(dest_path)
                    page.wait_for_timeout(1200)
                except Exception as e:
                    write_status("DOWNLOAD_WARNING", f"Peringatan saat unduh {klaster}: {e}", downloaded_files)

            tatalaksana_count = 0
            tatalaksana_path = None
            try:
                mode_label = "FULL SCAN" if _CLI_ARGS.max_pages > 1 else "SLIDE AWAL (Data Terbaru)"
                write_status(
                    "SCRAPING_INDIVIDU",
                    f"Excel Agregat selesai. Menarik daftar pasien terbaru dari Tatalaksana ({mode_label}, maks {_CLI_ARGS.max_pages} halaman/tab)...",
                    downloaded_files,
                )
                individu_rows = scrape_tatalaksana_rows(page, max_pages_per_tab=_CLI_ARGS.max_pages)
                if individu_rows:
                    tatalaksana_path = os.path.join(INBOX_DIR, "asik_tatalaksana_individu.json")
                    with open(tatalaksana_path, "w", encoding="utf-8") as f:
                        json.dump(
                            {
                                "scraped_at": datetime.now(timezone.utc).isoformat(),
                                "source": "ASIK_TATALAKSANA_WEB",
                                "total": len(individu_rows),
                                "rows": individu_rows,
                            },
                            f,
                            ensure_ascii=False,
                            indent=2,
                        )
                    tatalaksana_count = len(individu_rows)
                    downloaded_files.append(f"asik_tatalaksana_individu.json ({tatalaksana_count} pasien)")
            except Exception as t_exc:
                write_status(
                    "SCRAPING_WARNING",
                    f"Excel Agregat berhasil, namun tarik Tatalaksana individu dilewati: {t_exc}",
                    downloaded_files,
                )

            try:
                browser.close()
            except Exception:
                pass

            if downloaded_files or tatalaksana_count > 0:
                write_status("IMPORTING", f"Mengimpor {len(downloaded_files)} sumber data ke database NUSA Sehati...", downloaded_files)
                subprocess.run(["php", "artisan", "nusa:sync-asik"], cwd=BASE_DIR, check=False)

                if _CLI_ARGS.api_url:
                    push_to_remote_api(
                        _CLI_ARGS.api_url.rstrip("/"),
                        _CLI_ARGS.email,
                        _CLI_ARGS.password,
                        downloaded_xlsx_paths,
                        tatalaksana_path,
                    )

                write_status("COMPLETED", f"Selesai! Data Agregat Excel & {tatalaksana_count} pasien individu Tatalaksana berhasil diimpor ke NUSA Sehati.", downloaded_files)
            else:
                write_status("ERROR", "Tidak ada file yang berhasil terunduh dari modal Laporan CKG.")
    except Exception as exc:
        write_status("ERROR", f"Terjadi kesalahan: {exc}")


if __name__ == "__main__":
    main()
