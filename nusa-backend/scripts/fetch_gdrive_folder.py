import json
import os
import re
import sys
import urllib.request


def extract_folder_id(url_or_id: str) -> str:
    m = re.search(r"/folders/([a-zA-Z0-9_-]+)", url_or_id)
    if m:
        return m.group(1)
    m2 = re.search(r"id=([a-zA-Z0-9_-]+)", url_or_id)
    if m2:
        return m2.group(1)
    return url_or_id.strip()


def scan_folder(folder_id: str, dest_dir: str, visited: set, downloaded: list, errors: list, total_entries: list):
    if folder_id in visited:
        return
    visited.add(folder_id)

    list_url = f"https://drive.google.com/embeddedfolderview?id={folder_id}#list"
    req = urllib.request.Request(list_url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            html = resp.read().decode("utf-8", errors="ignore")
    except Exception as e:
        errors.append({"file": f"folder:{folder_id}", "error": f"Gagal mengakses folder Google Drive: {e}"})
        return

    entries = re.findall(
        r'id="entry-([a-zA-Z0-9_-]+)".*?<a[^>]+href="([^"]+)"[^>]*>.*?<div class="flip-entry-title">([^<]+)</div>',
        html,
        re.DOTALL,
    )
    total_entries[0] += len(entries)

    for entry_id, href, title in entries:
        title_clean = title.strip()
        if "/folders/" in href:
            scan_folder(entry_id, dest_dir, visited, downloaded, errors, total_entries)
            continue

        is_xlsx = title_clean.lower().endswith(".xlsx")
        is_gsheet = "/spreadsheets/" in href
        if not is_xlsx and not is_gsheet:
            continue

        out_name = title_clean if is_xlsx else f"{title_clean}.xlsx"
        out_name = re.sub(r'[\\/:*?"<>|]+', "_", out_name)
        out_path = os.path.join(dest_dir, out_name)

        if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
            continue

        dl_url = (
            f"https://drive.google.com/uc?export=download&id={entry_id}"
            if is_xlsx
            else f"https://docs.google.com/spreadsheets/d/{entry_id}/export?format=xlsx"
        )
        try:
            dl_req = urllib.request.Request(dl_url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(dl_req, timeout=30) as dl_resp:
                content = dl_resp.read()
                if content[:2] != b"PK":
                    errors.append({"file": out_name, "error": "Bukan file .xlsx valid (pastikan akses folder 'Anyone with the link')."})
                    continue
                with open(out_path, "wb") as f:
                    f.write(content)
                downloaded.append(out_name)
        except Exception as e:
            errors.append({"file": out_name, "error": str(e)})


def main():
    if len(sys.argv) < 3:
        print(json.dumps({"ok": False, "error": "Usage: fetch_gdrive_folder.py <folder_url_or_id> <dest_dir>"}))
        sys.exit(1)

    folder_id = extract_folder_id(sys.argv[1])
    dest_dir = sys.argv[2]
    os.makedirs(dest_dir, exist_ok=True)

    visited = set()
    downloaded = []
    errors = []
    total_entries = [0]

    scan_folder(folder_id, dest_dir, visited, downloaded, errors, total_entries)

    print(json.dumps({
        "ok": len(errors) == 0,
        "folder_id": folder_id,
        "found_entries": total_entries[0],
        "downloaded": downloaded,
        "errors": errors,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
