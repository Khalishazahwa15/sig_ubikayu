#!/usr/bin/env python3
"""
Membuat database/seed.sql dari berkas sumber di folder data/.

Pakai ini kalau Anda mengubah data/*.json atau data/*.geojson dan ingin
membangun ulang seed.sql.

    python3 scripts/generate_seed.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "database" / "seed.sql"


def q(v):
    """Literal SQL aman (NULL / angka / teks)."""
    if v is None or v == "":
        return "NULL"
    if isinstance(v, bool):
        return "TRUE" if v else "FALSE"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def insert(table, cols, rows, conflict):
    if not rows:
        return ""
    values = ",\n".join("(" + ", ".join(q(c) for c in r) + ")" for r in rows)
    return f"INSERT INTO {table} ({', '.join(cols)}) VALUES\n{values}\n{conflict};\n\n"


periode = load("periode_data.json")
pabrik = load("direktori_pabrik.json")
titik = [f["properties"] | {"_coords": f["geometry"]["coordinates"]}
         for f in load("titik_sentra_ubi_kayu.geojson")["features"]]

sql = ["-- Dibuat otomatis oleh scripts/generate_seed.py - jangan diedit manual.\n"
       "-- Aman dijalankan ulang (ON CONFLICT DO NOTHING).\n\nBEGIN;\n\n"]

sql.append(insert(
    "periode_harga",
    ["kode_periode", "tanggal_lengkap", "nama_periode", "label_singkat", "tahun_bps", "tahun_data",
     "regulasi", "sumber_umum", "threshold_tinggi", "threshold_sedang",
     "catatan_tinggi", "catatan_sedang", "catatan_rendah"],
    [[p["kode_periode"], p.get("tanggal_lengkap"), p["nama_periode"], p.get("label_singkat") or p["kode_periode"],
      p.get("tahun_bps", "2025"), p.get("tahun_data"), p.get("regulasi"), p.get("sumber_umum"),
      p["threshold_tinggi"], p["threshold_sedang"],
      p.get("catatan_tinggi"), p.get("catatan_sedang"), p.get("catatan_rendah")] for p in periode],
    "ON CONFLICT (kode_periode) DO NOTHING"))

sql.append(insert(
    "direktori_pabrik",
    ["kode_pabrik", "kabupaten", "kecamatan", "nama_perusahaan", "lokasi_unit", "status_operasional",
     "sumber_verifikasi", "latitude", "longitude", "keyakinan_lokasi", "sumber_koordinat", "siap_impor"],
    [[d["kode_pabrik"], d["kabupaten"], d.get("kecamatan"), d["nama_perusahaan"], d.get("lokasi"),
      d.get("status"), d.get("sumber"), d.get("latitude"), d.get("longitude"),
      d.get("keyakinan_lokasi"), d.get("sumber_koordinat"), d.get("siap_impor") or "Belum"] for d in pabrik],
    "ON CONFLICT (kode_pabrik) DO NOTHING"))

sql.append(insert(
    "titik_sentra_ubikayu",
    ["id", "kode_pabrik", "nama_lokasi", "jenis_pembeli", "kabupaten", "kecamatan",
     "produksi_kab_ton", "keyakinan_lokasi", "sumber_koordinat", "latitude", "longitude"],
    [[t["id"], t.get("kode_pabrik"), t["nama_lokasi"], t["jenis_pembeli"], t["kabupaten"],
      t.get("kecamatan") or "-", t.get("produksi_kab_ton") or 0, t.get("keyakinan_lokasi"),
      t.get("sumber_koordinat"), t["_coords"][1], t["_coords"][0]] for t in titik],
    "ON CONFLICT (id) DO NOTHING"))

riwayat = []
for t in titik:
    for kode, h in (t.get("riwayat_harga") or {}).items():
        if not h.get("harga_beli") or float(h["harga_beli"]) <= 0:
            continue
        riwayat.append([t["id"], kode, h.get("jenis_data") or "Harga tercatat",
                        bool(h.get("is_dummy")), h["harga_beli"], h.get("rafaksi_persen") or 0,
                        h.get("sumber_data") or t.get("sumber_data")])
sql.append(insert(
    "harga_histori_ubikayu",
    ["titik_id", "kode_periode", "jenis_data", "is_dummy", "harga_beli", "rafaksi_persen", "sumber_data"],
    riwayat, "ON CONFLICT (titik_id, kode_periode) DO NOTHING"))

sql.append("SELECT setval(pg_get_serial_sequence('titik_sentra_ubikayu','id'),\n"
           "       COALESCE((SELECT MAX(id) FROM titik_sentra_ubikayu), 1), true);\n\nCOMMIT;\n")

OUT.write_text("".join(sql), encoding="utf-8")
print(f"OK -> {OUT.relative_to(ROOT)}  "
      f"(periode={len(periode)}, pabrik={len(pabrik)}, titik={len(titik)}, riwayat={len(riwayat)})")
