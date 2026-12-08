CREATE TABLE IF NOT EXISTS periode_referensi (
  kode_periode     VARCHAR(7) PRIMARY KEY,   -- format YYYY-MM
  tanggal_lengkap  DATE NOT NULL,
  nama_periode     TEXT NOT NULL,
  label_singkat    VARCHAR(20),
  tahun_bps        SMALLINT,
  regulasi         TEXT,
  sumber_umum      TEXT,
  threshold_tinggi NUMERIC(10,2),
  threshold_sedang NUMERIC(10,2),
  catatan_tinggi   TEXT,
  catatan_sedang   TEXT,
  catatan_rendah   TEXT
);

INSERT INTO periode_referensi VALUES
('2024-12','2024-12-12','Desember 2024 (Kesepakatan Pj. Gubernur)','Des 2024',2024,
 'Kesepakatan Pabrik Tapioka Lampung (Pj. Gubernur)',
 'Warta9.com & Rilis Pemprov Lampung (12/12/2024)',910,890,
 'Di atas Kesepakatan (≥ Rp 910/Kg)','Sesuai Kesepakatan (Rp 890 – 909/Kg)','Di bawah Kesepakatan (< Rp 890/Kg)'),
('2025-05','2025-05-12','Mei 2025 (Ingub Lampung No. 2/2025)','Mei 2025',2025,
 'Ingub Lampung No. 2/2025',
 'Ingub Lampung No. 2/2025, RMOL Lampung, CNN Indonesia (05/2025)',970,955,
 'Rafaksi ≤28% (Destinasi Utama)','Rafaksi 29% (Stabil)','Rafaksi ≥30% (Rentan Pasokan)'),
('2026-08','2026-08-31','Agustus 2026 (Pemantauan KPPU)','Agu 2026',2025,
 'Laporan Pemantauan KPPU / Media Regional (31/08/2026)',
 'Laporan Pemantauan KPPU / Media Regional (31/08/2026)',1900,1750,
 'Harga Tinggi KPPU (≥ Rp 1.900/Kg, Rafaksi 15%)','Harga Sedang (Rp 1.750 – 1.899/Kg)','Harga Rendah (< Rp 1.750/Kg)')
ON CONFLICT (kode_periode) DO NOTHING;

DROP TABLE IF EXISTS periode_harga;   -- versi lama, jika sempat dibuat
CREATE TABLE periode_harga (
  id             SERIAL PRIMARY KEY,
  titik_id       INTEGER NOT NULL REFERENCES titik_sentra_ubikayu(id) ON DELETE CASCADE,
  kode_periode   VARCHAR(7) NOT NULL REFERENCES periode_referensi(kode_periode),
  harga_beli     NUMERIC(10,2) NOT NULL,
  rafaksi_persen NUMERIC(5,2) NOT NULL DEFAULT 0,
  harga_bersih   NUMERIC(10,2) GENERATED ALWAYS AS (harga_beli * (1 - rafaksi_persen / 100)) STORED,
  sumber         TEXT,
  UNIQUE (titik_id, kode_periode)
);