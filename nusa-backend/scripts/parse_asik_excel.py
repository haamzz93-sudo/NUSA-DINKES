import json
import sys
import openpyxl

JIWAN_VILLAGES = {
    "jiwan": "Jiwan",
    "bukur": "Bukur",
    "sambirejo": "Sambirejo",
    "samberejo": "Sambirejo",
    "sukolilo": "Sukolilo",
    "kincang wetan": "Kincang Wetan",
    "kwangsen": "Kwangsen",
    "metesih": "Metesih",
    "grobogan": "Grobogan",
    "bedoho": "Bedoho",
    "bibrik": "Bibrik",
    "klagenserut": "Klagenserut",
    "klagen serut": "Klagenserut",
    "ngetrep": "Ngetrep",
    "teguhan": "Teguhan",
    "wayut": "Wayut",
}


def find_col(headers, candidates):
    for cand in candidates:
        cand_l = cand.lower()
        for idx, h in headers.items():
            if h and cand_l == str(h).strip().lower():
                return idx
    for cand in candidates:
        cand_l = cand.lower()
        for idx, h in headers.items():
            if h and cand_l in str(h).strip().lower():
                return idx
    return None


def num(val):
    if val is None or val == "":
        return 0
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return 0


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Missing xlsx file path"}))
        sys.exit(1)

    path = sys.argv[1]
    fname_lower = path.lower()
    group = "lansia" if "lansia" in fname_lower else "dewasa"

    wb = openpyxl.load_workbook(path, data_only=True)
    sheet_name = "Data Agregat CKG" if "Data Agregat CKG" in wb.sheetnames else wb.sheetnames[0]
    ws = wb[sheet_name]

    headers = {}
    for c in range(1, ws.max_column + 1):
        val = ws.cell(1, c).value
        if val is not None:
            headers[c] = str(val).strip()

    col_kec = find_col(headers, ["Kecamatan Domisili"])
    col_desa = find_col(headers, ["Desa/Kelurahan Domisili"])
    col_peserta = find_col(headers, ["Jumlah Peserta CKG"])
    col_dm_scr = find_col(headers, ["Jumlah Diskrining Gula Darah"])
    col_dm_cases = find_col(headers, ["Gula Darah Akhir (Diabetes)"])
    col_dm_hist = find_col(headers, ["Memiliki Riwayat Diabetes"])
    col_ht_scr = find_col(headers, ["Jumlah Diskrining Tekanan Darah"])
    col_ht_cases = find_col(headers, ["Hipertensi"])

    if not col_desa or not col_peserta:
        print(json.dumps({"ok": False, "error": "Format kolom Excel ASIK tidak dikenali (kolom Desa/Kelurahan Domisili atau Jumlah Peserta CKG tidak ditemukan)."}))
        sys.exit(1)

    villages = {}
    for r in range(2, ws.max_row + 1):
        kec = str(ws.cell(r, col_kec).value or "").strip().lower() if col_kec else "jiwan"
        desa_raw = str(ws.cell(r, col_desa).value or "").strip().lower()
        if kec and kec != "jiwan":
            continue
        canonical = JIWAN_VILLAGES.get(desa_raw)
        if not canonical:
            continue

        entry = villages.setdefault(canonical, {
            "screened": 0,
            "dm_screened": 0,
            "dm_cases": 0,
            "dm_history": 0,
            "ht_screened": 0,
            "ht_cases": 0,
        })
        entry["screened"] += num(ws.cell(r, col_peserta).value)
        if col_dm_scr:
            entry["dm_screened"] += num(ws.cell(r, col_dm_scr).value)
        if col_dm_cases:
            entry["dm_cases"] += num(ws.cell(r, col_dm_cases).value)
        if col_dm_hist:
            entry["dm_history"] += num(ws.cell(r, col_dm_hist).value)
        if col_ht_scr:
            entry["ht_screened"] += num(ws.cell(r, col_ht_scr).value)
        if col_ht_cases:
            entry["ht_cases"] += num(ws.cell(r, col_ht_cases).value)

    print(json.dumps({
        "ok": True,
        "group": group,
        "sheet": sheet_name,
        "villages_count": len(villages),
        "villages": villages,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
