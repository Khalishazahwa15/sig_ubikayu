-- Migrasi data dari SIG Lampung (5) ke database Neon yang SUDAH berisi data.
-- Aman dijalankan lebih dari sekali (tidak menggandakan data). Jalankan di Neon > SQL Editor.

BEGIN;

-- 1) Koreksi harga yang berubah pada titik lama
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Budi Starch & Sweetener Tbk (Unit 1, 2, 3)' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Umas Jaya Agrotama' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Florindo Makmur (Unit 1 & 2)' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Teguhwibawa Bhakti Persada' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Tedco Agri Makmur' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Mitra Pati Mas' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Hamparan Bumi Mas Abadi' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1350, rafaksi_persen=20, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='CNN Indonesia (12/05/2025) & Pemprov Lampung (Ingub No. 2/2025)', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2025-05' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Hamparan Bumi Mas Abadi' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Sinar Agro Semesta (Unit Lamteng)' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Budi Starch & Sweetener Tbk (Unit Lamtim)' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='CV Way Raman' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='CV Lautan Intan' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PR Muara Jaya' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Sungai Bungur Indo Perkasa' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='Berjaya Tapioka (Unit Lamtim)' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Budi Starch & Sweetener Tbk (Unit 1 & 2)' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1770, rafaksi_persen=16, jenis_data='Data Estimasi / Simulasi', is_dummy=TRUE, sumber_data='Estimasi Interpolasi Historis (2026-05) — Data Simulasi WebGIS', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2026-05' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Budi Starch & Sweetener Tbk (Unit 1 & 2)' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Samudera Intan Tapioka' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Surya Intan Tapioka' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1400, rafaksi_persen=15, jenis_data='Acuan kebijakan', is_dummy=FALSE, sumber_data='Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2024-12' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Budi Starch & Sweetener Tbk (Unit Tuba)' ORDER BY id LIMIT 1);
UPDATE harga_histori_ubikayu SET harga_beli=1700, rafaksi_persen=15, jenis_data='Data Estimasi / Simulasi', is_dummy=TRUE, sumber_data='Estimasi Interpolasi Historis (2026-05) — Data Simulasi WebGIS', updated_at=CURRENT_TIMESTAMP WHERE kode_periode='2026-05' AND titik_id=(SELECT id FROM titik_sentra_ubikayu WHERE nama_lokasi='PT Budi Starch & Sweetener Tbk (Unit Tuba)' ORDER BY id LIMIT 1);

-- 2) Titik baru (lapak pengumpul), dilewati bila nama sudah ada
INSERT INTO titik_sentra_ubikayu (kode_pabrik, nama_lokasi, jenis_pembeli, kabupaten, kecamatan, produksi_kab_ton, keyakinan_lokasi, sumber_koordinat, latitude, longitude)
SELECT 'LPG-TBB-01', 'Lapak Singkong PT Benad', 'Lapak Pengumpul', 'Tulang Bawang Barat', 'Tulang Bawang Tengah', 767858, 'Tinggi', 'Referensi Lapangan WebGIS', -4.451, 105.052
WHERE NOT EXISTS (SELECT 1 FROM titik_sentra_ubikayu WHERE nama_lokasi='Lapak Singkong PT Benad');
INSERT INTO titik_sentra_ubikayu (kode_pabrik, nama_lokasi, jenis_pembeli, kabupaten, kecamatan, produksi_kab_ton, keyakinan_lokasi, sumber_koordinat, latitude, longitude)
SELECT 'LPG-LMU-01', 'Lapak Singkong Sawojajar', 'Lapak Pengumpul', 'Lampung Utara', 'Kotabumi Utara', 829971, 'Tinggi', 'Referensi Lapangan WebGIS', -4.765, 104.938
WHERE NOT EXISTS (SELECT 1 FROM titik_sentra_ubikayu WHERE nama_lokasi='Lapak Singkong Sawojajar');
INSERT INTO titik_sentra_ubikayu (kode_pabrik, nama_lokasi, jenis_pembeli, kabupaten, kecamatan, produksi_kab_ton, keyakinan_lokasi, sumber_koordinat, latitude, longitude)
SELECT 'LPG-LMU-02', 'Lapak Singkong Abung Barat', 'Lapak Pengumpul', 'Lampung Utara', 'Abung Barat', 829971, 'Tinggi', 'Referensi Lapangan WebGIS', -4.842, 104.755
WHERE NOT EXISTS (SELECT 1 FROM titik_sentra_ubikayu WHERE nama_lokasi='Lapak Singkong Abung Barat');
INSERT INTO titik_sentra_ubikayu (kode_pabrik, nama_lokasi, jenis_pembeli, kabupaten, kecamatan, produksi_kab_ton, keyakinan_lokasi, sumber_koordinat, latitude, longitude)
SELECT 'LPG-LTM-01', 'Lapak Singkong Gunung Balak', 'Lapak Pengumpul', 'Lampung Timur', 'Bandar Sribhawono', 1939466, 'Tinggi', 'Referensi Lapangan WebGIS', -5.265, 105.612
WHERE NOT EXISTS (SELECT 1 FROM titik_sentra_ubikayu WHERE nama_lokasi='Lapak Singkong Gunung Balak');
INSERT INTO titik_sentra_ubikayu (kode_pabrik, nama_lokasi, jenis_pembeli, kabupaten, kecamatan, produksi_kab_ton, keyakinan_lokasi, sumber_koordinat, latitude, longitude)
SELECT 'LPG-LMT-01', 'Timbangan Sahabat Tani Nusantara', 'Lapak Pengumpul', 'Lampung Tengah', 'Seputih Mataram', 2891618, 'Tinggi', 'Referensi Lapangan WebGIS', -4.738, 105.412
WHERE NOT EXISTS (SELECT 1 FROM titik_sentra_ubikayu WHERE nama_lokasi='Timbangan Sahabat Tani Nusantara');

-- 3) Riwayat harga titik baru (48 periode per titik)
INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
SELECT t.id, v.kode_periode, v.jenis_data, v.is_dummy, v.harga_beli, v.rafaksi_persen, v.sumber_data
FROM titik_sentra_ubikayu t, (VALUES
  ('2023-01', 'Data Estimasi / Simulasi', TRUE, 1170, 14, 'Estimasi Interpolasi Historis (2023-01) — Data Simulasi WebGIS'),
  ('2023-02', 'Data Estimasi / Simulasi', TRUE, 1200, 14, 'Estimasi Interpolasi Historis (2023-02) — Data Simulasi WebGIS'),
  ('2023-03', 'Data Estimasi / Simulasi', TRUE, 1210, 15, 'Estimasi Interpolasi Historis (2023-03) — Data Simulasi WebGIS'),
  ('2023-04', 'Data Estimasi / Simulasi', TRUE, 1240, 15, 'Estimasi Interpolasi Historis (2023-04) — Data Simulasi WebGIS'),
  ('2023-05', 'Data Estimasi / Simulasi', TRUE, 1270, 14, 'Estimasi Interpolasi Historis (2023-05) — Data Simulasi WebGIS'),
  ('2023-06', 'Data Estimasi / Simulasi', TRUE, 1300, 15, 'Estimasi Interpolasi Historis (2023-06) — Data Simulasi WebGIS'),
  ('2023-07', 'Data Estimasi / Simulasi', TRUE, 1320, 13, 'Estimasi Interpolasi Historis (2023-07) — Data Simulasi WebGIS'),
  ('2023-08', 'Data Estimasi / Simulasi', TRUE, 1330, 15, 'Estimasi Interpolasi Historis (2023-08) — Data Simulasi WebGIS'),
  ('2023-09', 'Data Estimasi / Simulasi', TRUE, 1300, 15, 'Estimasi Interpolasi Historis (2023-09) — Data Simulasi WebGIS'),
  ('2023-10', 'Data Estimasi / Simulasi', TRUE, 1300, 15, 'Estimasi Interpolasi Historis (2023-10) — Data Simulasi WebGIS'),
  ('2023-11', 'Data Estimasi / Simulasi', TRUE, 1270, 17, 'Estimasi Interpolasi Historis (2023-11) — Data Simulasi WebGIS'),
  ('2023-12', 'Data Estimasi / Simulasi', TRUE, 1250, 17, 'Estimasi Interpolasi Historis (2023-12) — Data Simulasi WebGIS'),
  ('2024-01', 'Data Estimasi / Simulasi', TRUE, 1250, 17, 'Estimasi Interpolasi Historis (2024-01) — Data Simulasi WebGIS'),
  ('2024-02', 'Data Estimasi / Simulasi', TRUE, 1210, 18, 'Estimasi Interpolasi Historis (2024-02) — Data Simulasi WebGIS'),
  ('2024-03', 'Data Estimasi / Simulasi', TRUE, 1210, 18, 'Estimasi Interpolasi Historis (2024-03) — Data Simulasi WebGIS'),
  ('2024-04', 'Data Estimasi / Simulasi', TRUE, 1180, 18, 'Estimasi Interpolasi Historis (2024-04) — Data Simulasi WebGIS'),
  ('2024-05', 'Data Estimasi / Simulasi', TRUE, 1170, 19, 'Estimasi Interpolasi Historis (2024-05) — Data Simulasi WebGIS'),
  ('2024-06', 'Data Estimasi / Simulasi', TRUE, 1140, 20, 'Estimasi Interpolasi Historis (2024-06) — Data Simulasi WebGIS'),
  ('2024-07', 'Data Estimasi / Simulasi', TRUE, 1120, 19, 'Estimasi Interpolasi Historis (2024-07) — Data Simulasi WebGIS'),
  ('2024-08', 'Data Estimasi / Simulasi', TRUE, 1100, 21, 'Estimasi Interpolasi Historis (2024-08) — Data Simulasi WebGIS'),
  ('2024-09', 'Data Estimasi / Simulasi', TRUE, 1080, 21, 'Estimasi Interpolasi Historis (2024-09) — Data Simulasi WebGIS'),
  ('2024-10', 'Data Estimasi / Simulasi', TRUE, 1030, 24, 'Estimasi Interpolasi Historis (2024-10) — Data Simulasi WebGIS'),
  ('2024-11', 'Data Estimasi / Simulasi', TRUE, 1030, 23, 'Estimasi Interpolasi Historis (2024-11) — Data Simulasi WebGIS'),
  ('2024-12', 'Acuan kebijakan', FALSE, 1200, 17, 'Penyesuaian Margin Lapak terhadap Acuan Pemprov Lampung (23/12/2024)'),
  ('2025-01', 'Data Estimasi / Simulasi', TRUE, 1180, 18, 'Estimasi Interpolasi Historis (2025-01) — Data Simulasi WebGIS'),
  ('2025-02', 'Data Estimasi / Simulasi', TRUE, 1180, 21, 'Estimasi Interpolasi Historis (2025-02) — Data Simulasi WebGIS'),
  ('2025-03', 'Data Estimasi / Simulasi', TRUE, 1150, 25, 'Estimasi Interpolasi Historis (2025-03) — Data Simulasi WebGIS'),
  ('2025-04', 'Data Estimasi / Simulasi', TRUE, 1160, 29, 'Estimasi Interpolasi Historis (2025-04) — Data Simulasi WebGIS'),
  ('2025-05', 'Acuan kebijakan', FALSE, 1150, 30, 'Penyesuaian Margin Lapak terhadap Ingub No. 2/2025 (12/05/2025)'),
  ('2025-06', 'Data Estimasi / Simulasi', TRUE, 1160, 29, 'Estimasi Interpolasi Historis (2025-06) — Data Simulasi WebGIS'),
  ('2025-07', 'Data Estimasi / Simulasi', TRUE, 1180, 26, 'Estimasi Interpolasi Historis (2025-07) — Data Simulasi WebGIS'),
  ('2025-08', 'Data Estimasi / Simulasi', TRUE, 1190, 27, 'Estimasi Interpolasi Historis (2025-08) — Data Simulasi WebGIS'),
  ('2025-09', 'Data Estimasi / Simulasi', TRUE, 1230, 25, 'Estimasi Interpolasi Historis (2025-09) — Data Simulasi WebGIS'),
  ('2025-10', 'Data Estimasi / Simulasi', TRUE, 1250, 23, 'Estimasi Interpolasi Historis (2025-10) — Data Simulasi WebGIS'),
  ('2025-11', 'Data Estimasi / Simulasi', TRUE, 1270, 22, 'Estimasi Interpolasi Historis (2025-11) — Data Simulasi WebGIS'),
  ('2025-12', 'Data Estimasi / Simulasi', TRUE, 1280, 20, 'Estimasi Interpolasi Historis (2025-12) — Data Simulasi WebGIS'),
  ('2026-01', 'Data Estimasi / Simulasi', TRUE, 1300, 21, 'Estimasi Interpolasi Historis (2026-01) — Data Simulasi WebGIS'),
  ('2026-02', 'Data Estimasi / Simulasi', TRUE, 1320, 20, 'Estimasi Interpolasi Historis (2026-02) — Data Simulasi WebGIS'),
  ('2026-03', 'Data Estimasi / Simulasi', TRUE, 1370, 19, 'Estimasi Interpolasi Historis (2026-03) — Data Simulasi WebGIS'),
  ('2026-04', 'Data Estimasi / Simulasi', TRUE, 1440, 17, 'Estimasi Interpolasi Historis (2026-04) — Data Simulasi WebGIS'),
  ('2026-05', 'Data Estimasi / Simulasi', TRUE, 1510, 15, 'Estimasi Interpolasi Historis (2026-05) — Data Simulasi WebGIS'),
  ('2026-06', 'Data Estimasi / Simulasi', TRUE, 1540, 17, 'Estimasi Interpolasi Historis (2026-06) — Data Simulasi WebGIS'),
  ('2026-07', 'Data Estimasi / Simulasi', TRUE, 1550, 15, 'Estimasi Interpolasi Historis (2026-07) — Data Simulasi WebGIS'),
  ('2026-08', 'Data Estimasi / Simulasi', TRUE, 1560, 16, 'Estimasi Interpolasi Historis (2026-08) — Data Simulasi WebGIS'),
  ('2026-09', 'Data Estimasi / Simulasi', TRUE, 1600, 16, 'Estimasi Interpolasi Historis (2026-09) — Data Simulasi WebGIS'),
  ('2026-10', 'Data Estimasi / Simulasi', TRUE, 1600, 15, 'Estimasi Interpolasi Historis (2026-10) — Data Simulasi WebGIS'),
  ('2026-11', 'Data Estimasi / Simulasi', TRUE, 1620, 15, 'Estimasi Interpolasi Historis (2026-11) — Data Simulasi WebGIS'),
  ('2026-12', 'Data Survei Lapak', FALSE, 1650, 15, 'Data Referensi Harga Beli Lapak Pengumpul (2026-12)')
) AS v(kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
WHERE t.nama_lokasi='Lapak Singkong PT Benad'
ON CONFLICT (titik_id, kode_periode) DO NOTHING;

INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
SELECT t.id, v.kode_periode, v.jenis_data, v.is_dummy, v.harga_beli, v.rafaksi_persen, v.sumber_data
FROM titik_sentra_ubikayu t, (VALUES
  ('2023-01', 'Data Estimasi / Simulasi', TRUE, 1190, 15, 'Estimasi Interpolasi Historis (2023-01) — Data Simulasi WebGIS'),
  ('2023-02', 'Data Estimasi / Simulasi', TRUE, 1220, 15, 'Estimasi Interpolasi Historis (2023-02) — Data Simulasi WebGIS'),
  ('2023-03', 'Data Estimasi / Simulasi', TRUE, 1230, 16, 'Estimasi Interpolasi Historis (2023-03) — Data Simulasi WebGIS'),
  ('2023-04', 'Data Estimasi / Simulasi', TRUE, 1260, 16, 'Estimasi Interpolasi Historis (2023-04) — Data Simulasi WebGIS'),
  ('2023-05', 'Data Estimasi / Simulasi', TRUE, 1290, 15, 'Estimasi Interpolasi Historis (2023-05) — Data Simulasi WebGIS'),
  ('2023-06', 'Data Estimasi / Simulasi', TRUE, 1320, 16, 'Estimasi Interpolasi Historis (2023-06) — Data Simulasi WebGIS'),
  ('2023-07', 'Data Estimasi / Simulasi', TRUE, 1340, 14, 'Estimasi Interpolasi Historis (2023-07) — Data Simulasi WebGIS'),
  ('2023-08', 'Data Estimasi / Simulasi', TRUE, 1360, 16, 'Estimasi Interpolasi Historis (2023-08) — Data Simulasi WebGIS'),
  ('2023-09', 'Data Estimasi / Simulasi', TRUE, 1320, 16, 'Estimasi Interpolasi Historis (2023-09) — Data Simulasi WebGIS'),
  ('2023-10', 'Data Estimasi / Simulasi', TRUE, 1320, 16, 'Estimasi Interpolasi Historis (2023-10) — Data Simulasi WebGIS'),
  ('2023-11', 'Data Estimasi / Simulasi', TRUE, 1300, 18, 'Estimasi Interpolasi Historis (2023-11) — Data Simulasi WebGIS'),
  ('2023-12', 'Data Estimasi / Simulasi', TRUE, 1270, 18, 'Estimasi Interpolasi Historis (2023-12) — Data Simulasi WebGIS'),
  ('2024-01', 'Data Estimasi / Simulasi', TRUE, 1270, 18, 'Estimasi Interpolasi Historis (2024-01) — Data Simulasi WebGIS'),
  ('2024-02', 'Data Estimasi / Simulasi', TRUE, 1240, 19, 'Estimasi Interpolasi Historis (2024-02) — Data Simulasi WebGIS'),
  ('2024-03', 'Data Estimasi / Simulasi', TRUE, 1230, 19, 'Estimasi Interpolasi Historis (2024-03) — Data Simulasi WebGIS'),
  ('2024-04', 'Data Estimasi / Simulasi', TRUE, 1200, 19, 'Estimasi Interpolasi Historis (2024-04) — Data Simulasi WebGIS'),
  ('2024-05', 'Data Estimasi / Simulasi', TRUE, 1190, 20, 'Estimasi Interpolasi Historis (2024-05) — Data Simulasi WebGIS'),
  ('2024-06', 'Data Estimasi / Simulasi', TRUE, 1160, 21, 'Estimasi Interpolasi Historis (2024-06) — Data Simulasi WebGIS'),
  ('2024-07', 'Data Estimasi / Simulasi', TRUE, 1140, 20, 'Estimasi Interpolasi Historis (2024-07) — Data Simulasi WebGIS'),
  ('2024-08', 'Data Estimasi / Simulasi', TRUE, 1120, 22, 'Estimasi Interpolasi Historis (2024-08) — Data Simulasi WebGIS'),
  ('2024-09', 'Data Estimasi / Simulasi', TRUE, 1100, 22, 'Estimasi Interpolasi Historis (2024-09) — Data Simulasi WebGIS'),
  ('2024-10', 'Data Estimasi / Simulasi', TRUE, 1050, 25, 'Estimasi Interpolasi Historis (2024-10) — Data Simulasi WebGIS'),
  ('2024-11', 'Data Estimasi / Simulasi', TRUE, 1050, 24, 'Estimasi Interpolasi Historis (2024-11) — Data Simulasi WebGIS'),
  ('2024-12', 'Acuan kebijakan', FALSE, 1220, 18, 'Penyesuaian Margin Lapak terhadap Acuan Pemprov Lampung (23/12/2024)'),
  ('2025-01', 'Data Estimasi / Simulasi', TRUE, 1200, 19, 'Estimasi Interpolasi Historis (2025-01) — Data Simulasi WebGIS'),
  ('2025-02', 'Data Estimasi / Simulasi', TRUE, 1200, 22, 'Estimasi Interpolasi Historis (2025-02) — Data Simulasi WebGIS'),
  ('2025-03', 'Data Estimasi / Simulasi', TRUE, 1170, 26, 'Estimasi Interpolasi Historis (2025-03) — Data Simulasi WebGIS'),
  ('2025-04', 'Data Estimasi / Simulasi', TRUE, 1180, 30, 'Estimasi Interpolasi Historis (2025-04) — Data Simulasi WebGIS'),
  ('2025-05', 'Acuan kebijakan', FALSE, 1180, 30, 'Penyesuaian Margin Lapak terhadap Ingub No. 2/2025 (12/05/2025)'),
  ('2025-06', 'Data Estimasi / Simulasi', TRUE, 1180, 30, 'Estimasi Interpolasi Historis (2025-06) — Data Simulasi WebGIS'),
  ('2025-07', 'Data Estimasi / Simulasi', TRUE, 1200, 27, 'Estimasi Interpolasi Historis (2025-07) — Data Simulasi WebGIS'),
  ('2025-08', 'Data Estimasi / Simulasi', TRUE, 1210, 28, 'Estimasi Interpolasi Historis (2025-08) — Data Simulasi WebGIS'),
  ('2025-09', 'Data Estimasi / Simulasi', TRUE, 1250, 26, 'Estimasi Interpolasi Historis (2025-09) — Data Simulasi WebGIS'),
  ('2025-10', 'Data Estimasi / Simulasi', TRUE, 1270, 24, 'Estimasi Interpolasi Historis (2025-10) — Data Simulasi WebGIS'),
  ('2025-11', 'Data Estimasi / Simulasi', TRUE, 1300, 23, 'Estimasi Interpolasi Historis (2025-11) — Data Simulasi WebGIS'),
  ('2025-12', 'Data Estimasi / Simulasi', TRUE, 1310, 21, 'Estimasi Interpolasi Historis (2025-12) — Data Simulasi WebGIS'),
  ('2026-01', 'Data Estimasi / Simulasi', TRUE, 1320, 22, 'Estimasi Interpolasi Historis (2026-01) — Data Simulasi WebGIS'),
  ('2026-02', 'Data Estimasi / Simulasi', TRUE, 1340, 21, 'Estimasi Interpolasi Historis (2026-02) — Data Simulasi WebGIS'),
  ('2026-03', 'Data Estimasi / Simulasi', TRUE, 1390, 20, 'Estimasi Interpolasi Historis (2026-03) — Data Simulasi WebGIS'),
  ('2026-04', 'Data Estimasi / Simulasi', TRUE, 1460, 18, 'Estimasi Interpolasi Historis (2026-04) — Data Simulasi WebGIS'),
  ('2026-05', 'Data Estimasi / Simulasi', TRUE, 1540, 16, 'Estimasi Interpolasi Historis (2026-05) — Data Simulasi WebGIS'),
  ('2026-06', 'Data Estimasi / Simulasi', TRUE, 1570, 18, 'Estimasi Interpolasi Historis (2026-06) — Data Simulasi WebGIS'),
  ('2026-07', 'Data Estimasi / Simulasi', TRUE, 1580, 16, 'Estimasi Interpolasi Historis (2026-07) — Data Simulasi WebGIS'),
  ('2026-08', 'Data Estimasi / Simulasi', TRUE, 1590, 17, 'Estimasi Interpolasi Historis (2026-08) — Data Simulasi WebGIS'),
  ('2026-09', 'Data Estimasi / Simulasi', TRUE, 1630, 17, 'Estimasi Interpolasi Historis (2026-09) — Data Simulasi WebGIS'),
  ('2026-10', 'Data Estimasi / Simulasi', TRUE, 1630, 16, 'Estimasi Interpolasi Historis (2026-10) — Data Simulasi WebGIS'),
  ('2026-11', 'Data Estimasi / Simulasi', TRUE, 1650, 16, 'Estimasi Interpolasi Historis (2026-11) — Data Simulasi WebGIS'),
  ('2026-12', 'Data Survei Lapak', FALSE, 1680, 16, 'Data Referensi Harga Beli Lapak Pengumpul (2026-12)')
) AS v(kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
WHERE t.nama_lokasi='Lapak Singkong Sawojajar'
ON CONFLICT (titik_id, kode_periode) DO NOTHING;

INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
SELECT t.id, v.kode_periode, v.jenis_data, v.is_dummy, v.harga_beli, v.rafaksi_persen, v.sumber_data
FROM titik_sentra_ubikayu t, (VALUES
  ('2023-01', 'Data Estimasi / Simulasi', TRUE, 1210, 14, 'Estimasi Interpolasi Historis (2023-01) — Data Simulasi WebGIS'),
  ('2023-02', 'Data Estimasi / Simulasi', TRUE, 1230, 14, 'Estimasi Interpolasi Historis (2023-02) — Data Simulasi WebGIS'),
  ('2023-03', 'Data Estimasi / Simulasi', TRUE, 1240, 15, 'Estimasi Interpolasi Historis (2023-03) — Data Simulasi WebGIS'),
  ('2023-04', 'Data Estimasi / Simulasi', TRUE, 1280, 15, 'Estimasi Interpolasi Historis (2023-04) — Data Simulasi WebGIS'),
  ('2023-05', 'Data Estimasi / Simulasi', TRUE, 1300, 14, 'Estimasi Interpolasi Historis (2023-05) — Data Simulasi WebGIS'),
  ('2023-06', 'Data Estimasi / Simulasi', TRUE, 1340, 15, 'Estimasi Interpolasi Historis (2023-06) — Data Simulasi WebGIS'),
  ('2023-07', 'Data Estimasi / Simulasi', TRUE, 1360, 13, 'Estimasi Interpolasi Historis (2023-07) — Data Simulasi WebGIS'),
  ('2023-08', 'Data Estimasi / Simulasi', TRUE, 1370, 15, 'Estimasi Interpolasi Historis (2023-08) — Data Simulasi WebGIS'),
  ('2023-09', 'Data Estimasi / Simulasi', TRUE, 1340, 15, 'Estimasi Interpolasi Historis (2023-09) — Data Simulasi WebGIS'),
  ('2023-10', 'Data Estimasi / Simulasi', TRUE, 1340, 15, 'Estimasi Interpolasi Historis (2023-10) — Data Simulasi WebGIS'),
  ('2023-11', 'Data Estimasi / Simulasi', TRUE, 1310, 17, 'Estimasi Interpolasi Historis (2023-11) — Data Simulasi WebGIS'),
  ('2023-12', 'Data Estimasi / Simulasi', TRUE, 1290, 17, 'Estimasi Interpolasi Historis (2023-12) — Data Simulasi WebGIS'),
  ('2024-01', 'Data Estimasi / Simulasi', TRUE, 1290, 17, 'Estimasi Interpolasi Historis (2024-01) — Data Simulasi WebGIS'),
  ('2024-02', 'Data Estimasi / Simulasi', TRUE, 1250, 18, 'Estimasi Interpolasi Historis (2024-02) — Data Simulasi WebGIS'),
  ('2024-03', 'Data Estimasi / Simulasi', TRUE, 1240, 18, 'Estimasi Interpolasi Historis (2024-03) — Data Simulasi WebGIS'),
  ('2024-04', 'Data Estimasi / Simulasi', TRUE, 1220, 18, 'Estimasi Interpolasi Historis (2024-04) — Data Simulasi WebGIS'),
  ('2024-05', 'Data Estimasi / Simulasi', TRUE, 1210, 19, 'Estimasi Interpolasi Historis (2024-05) — Data Simulasi WebGIS'),
  ('2024-06', 'Data Estimasi / Simulasi', TRUE, 1170, 20, 'Estimasi Interpolasi Historis (2024-06) — Data Simulasi WebGIS'),
  ('2024-07', 'Data Estimasi / Simulasi', TRUE, 1150, 19, 'Estimasi Interpolasi Historis (2024-07) — Data Simulasi WebGIS'),
  ('2024-08', 'Data Estimasi / Simulasi', TRUE, 1140, 21, 'Estimasi Interpolasi Historis (2024-08) — Data Simulasi WebGIS'),
  ('2024-09', 'Data Estimasi / Simulasi', TRUE, 1110, 21, 'Estimasi Interpolasi Historis (2024-09) — Data Simulasi WebGIS'),
  ('2024-10', 'Data Estimasi / Simulasi', TRUE, 1070, 24, 'Estimasi Interpolasi Historis (2024-10) — Data Simulasi WebGIS'),
  ('2024-11', 'Data Estimasi / Simulasi', TRUE, 1070, 23, 'Estimasi Interpolasi Historis (2024-11) — Data Simulasi WebGIS'),
  ('2024-12', 'Acuan kebijakan', FALSE, 1230, 17, 'Penyesuaian Margin Lapak terhadap Acuan Pemprov Lampung (23/12/2024)'),
  ('2025-01', 'Data Estimasi / Simulasi', TRUE, 1220, 18, 'Estimasi Interpolasi Historis (2025-01) — Data Simulasi WebGIS'),
  ('2025-02', 'Data Estimasi / Simulasi', TRUE, 1220, 21, 'Estimasi Interpolasi Historis (2025-02) — Data Simulasi WebGIS'),
  ('2025-03', 'Data Estimasi / Simulasi', TRUE, 1180, 25, 'Estimasi Interpolasi Historis (2025-03) — Data Simulasi WebGIS'),
  ('2025-04', 'Data Estimasi / Simulasi', TRUE, 1200, 29, 'Estimasi Interpolasi Historis (2025-04) — Data Simulasi WebGIS'),
  ('2025-05', 'Acuan kebijakan', FALSE, 1190, 30, 'Penyesuaian Margin Lapak terhadap Ingub No. 2/2025 (12/05/2025)'),
  ('2025-06', 'Data Estimasi / Simulasi', TRUE, 1200, 29, 'Estimasi Interpolasi Historis (2025-06) — Data Simulasi WebGIS'),
  ('2025-07', 'Data Estimasi / Simulasi', TRUE, 1220, 26, 'Estimasi Interpolasi Historis (2025-07) — Data Simulasi WebGIS'),
  ('2025-08', 'Data Estimasi / Simulasi', TRUE, 1220, 27, 'Estimasi Interpolasi Historis (2025-08) — Data Simulasi WebGIS'),
  ('2025-09', 'Data Estimasi / Simulasi', TRUE, 1270, 25, 'Estimasi Interpolasi Historis (2025-09) — Data Simulasi WebGIS'),
  ('2025-10', 'Data Estimasi / Simulasi', TRUE, 1290, 23, 'Estimasi Interpolasi Historis (2025-10) — Data Simulasi WebGIS'),
  ('2025-11', 'Data Estimasi / Simulasi', TRUE, 1310, 22, 'Estimasi Interpolasi Historis (2025-11) — Data Simulasi WebGIS'),
  ('2025-12', 'Data Estimasi / Simulasi', TRUE, 1320, 20, 'Estimasi Interpolasi Historis (2025-12) — Data Simulasi WebGIS'),
  ('2026-01', 'Data Estimasi / Simulasi', TRUE, 1340, 21, 'Estimasi Interpolasi Historis (2026-01) — Data Simulasi WebGIS'),
  ('2026-02', 'Data Estimasi / Simulasi', TRUE, 1360, 20, 'Estimasi Interpolasi Historis (2026-02) — Data Simulasi WebGIS'),
  ('2026-03', 'Data Estimasi / Simulasi', TRUE, 1410, 19, 'Estimasi Interpolasi Historis (2026-03) — Data Simulasi WebGIS'),
  ('2026-04', 'Data Estimasi / Simulasi', TRUE, 1480, 17, 'Estimasi Interpolasi Historis (2026-04) — Data Simulasi WebGIS'),
  ('2026-05', 'Data Estimasi / Simulasi', TRUE, 1560, 15, 'Estimasi Interpolasi Historis (2026-05) — Data Simulasi WebGIS'),
  ('2026-06', 'Data Estimasi / Simulasi', TRUE, 1590, 17, 'Estimasi Interpolasi Historis (2026-06) — Data Simulasi WebGIS'),
  ('2026-07', 'Data Estimasi / Simulasi', TRUE, 1590, 15, 'Estimasi Interpolasi Historis (2026-07) — Data Simulasi WebGIS'),
  ('2026-08', 'Data Estimasi / Simulasi', TRUE, 1610, 16, 'Estimasi Interpolasi Historis (2026-08) — Data Simulasi WebGIS'),
  ('2026-09', 'Data Estimasi / Simulasi', TRUE, 1650, 16, 'Estimasi Interpolasi Historis (2026-09) — Data Simulasi WebGIS'),
  ('2026-10', 'Data Estimasi / Simulasi', TRUE, 1650, 15, 'Estimasi Interpolasi Historis (2026-10) — Data Simulasi WebGIS'),
  ('2026-11', 'Data Estimasi / Simulasi', TRUE, 1670, 15, 'Estimasi Interpolasi Historis (2026-11) — Data Simulasi WebGIS'),
  ('2026-12', 'Data Survei Lapak', FALSE, 1700, 15, 'Data Referensi Harga Beli Lapak Pengumpul (2026-12)')
) AS v(kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
WHERE t.nama_lokasi='Lapak Singkong Abung Barat'
ON CONFLICT (titik_id, kode_periode) DO NOTHING;

INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
SELECT t.id, v.kode_periode, v.jenis_data, v.is_dummy, v.harga_beli, v.rafaksi_persen, v.sumber_data
FROM titik_sentra_ubikayu t, (VALUES
  ('2023-01', 'Data Estimasi / Simulasi', TRUE, 1240, 13, 'Estimasi Interpolasi Historis (2023-01) — Data Simulasi WebGIS'),
  ('2023-02', 'Data Estimasi / Simulasi', TRUE, 1270, 13, 'Estimasi Interpolasi Historis (2023-02) — Data Simulasi WebGIS'),
  ('2023-03', 'Data Estimasi / Simulasi', TRUE, 1280, 14, 'Estimasi Interpolasi Historis (2023-03) — Data Simulasi WebGIS'),
  ('2023-04', 'Data Estimasi / Simulasi', TRUE, 1310, 14, 'Estimasi Interpolasi Historis (2023-04) — Data Simulasi WebGIS'),
  ('2023-05', 'Data Estimasi / Simulasi', TRUE, 1340, 13, 'Estimasi Interpolasi Historis (2023-05) — Data Simulasi WebGIS'),
  ('2023-06', 'Data Estimasi / Simulasi', TRUE, 1380, 14, 'Estimasi Interpolasi Historis (2023-06) — Data Simulasi WebGIS'),
  ('2023-07', 'Data Estimasi / Simulasi', TRUE, 1400, 12, 'Estimasi Interpolasi Historis (2023-07) — Data Simulasi WebGIS'),
  ('2023-08', 'Data Estimasi / Simulasi', TRUE, 1410, 14, 'Estimasi Interpolasi Historis (2023-08) — Data Simulasi WebGIS'),
  ('2023-09', 'Data Estimasi / Simulasi', TRUE, 1380, 14, 'Estimasi Interpolasi Historis (2023-09) — Data Simulasi WebGIS'),
  ('2023-10', 'Data Estimasi / Simulasi', TRUE, 1380, 14, 'Estimasi Interpolasi Historis (2023-10) — Data Simulasi WebGIS'),
  ('2023-11', 'Data Estimasi / Simulasi', TRUE, 1350, 16, 'Estimasi Interpolasi Historis (2023-11) — Data Simulasi WebGIS'),
  ('2023-12', 'Data Estimasi / Simulasi', TRUE, 1320, 16, 'Estimasi Interpolasi Historis (2023-12) — Data Simulasi WebGIS'),
  ('2024-01', 'Data Estimasi / Simulasi', TRUE, 1320, 16, 'Estimasi Interpolasi Historis (2024-01) — Data Simulasi WebGIS'),
  ('2024-02', 'Data Estimasi / Simulasi', TRUE, 1290, 17, 'Estimasi Interpolasi Historis (2024-02) — Data Simulasi WebGIS'),
  ('2024-03', 'Data Estimasi / Simulasi', TRUE, 1280, 17, 'Estimasi Interpolasi Historis (2024-03) — Data Simulasi WebGIS'),
  ('2024-04', 'Data Estimasi / Simulasi', TRUE, 1250, 17, 'Estimasi Interpolasi Historis (2024-04) — Data Simulasi WebGIS'),
  ('2024-05', 'Data Estimasi / Simulasi', TRUE, 1240, 18, 'Estimasi Interpolasi Historis (2024-05) — Data Simulasi WebGIS'),
  ('2024-06', 'Data Estimasi / Simulasi', TRUE, 1210, 19, 'Estimasi Interpolasi Historis (2024-06) — Data Simulasi WebGIS'),
  ('2024-07', 'Data Estimasi / Simulasi', TRUE, 1190, 18, 'Estimasi Interpolasi Historis (2024-07) — Data Simulasi WebGIS'),
  ('2024-08', 'Data Estimasi / Simulasi', TRUE, 1170, 20, 'Estimasi Interpolasi Historis (2024-08) — Data Simulasi WebGIS'),
  ('2024-09', 'Data Estimasi / Simulasi', TRUE, 1140, 20, 'Estimasi Interpolasi Historis (2024-09) — Data Simulasi WebGIS'),
  ('2024-10', 'Data Estimasi / Simulasi', TRUE, 1100, 23, 'Estimasi Interpolasi Historis (2024-10) — Data Simulasi WebGIS'),
  ('2024-11', 'Data Estimasi / Simulasi', TRUE, 1100, 22, 'Estimasi Interpolasi Historis (2024-11) — Data Simulasi WebGIS'),
  ('2024-12', 'Acuan kebijakan', FALSE, 1270, 16, 'Penyesuaian Margin Lapak terhadap Acuan Pemprov Lampung (23/12/2024)'),
  ('2025-01', 'Data Estimasi / Simulasi', TRUE, 1250, 17, 'Estimasi Interpolasi Historis (2025-01) — Data Simulasi WebGIS'),
  ('2025-02', 'Data Estimasi / Simulasi', TRUE, 1250, 20, 'Estimasi Interpolasi Historis (2025-02) — Data Simulasi WebGIS'),
  ('2025-03', 'Data Estimasi / Simulasi', TRUE, 1220, 24, 'Estimasi Interpolasi Historis (2025-03) — Data Simulasi WebGIS'),
  ('2025-04', 'Data Estimasi / Simulasi', TRUE, 1230, 28, 'Estimasi Interpolasi Historis (2025-04) — Data Simulasi WebGIS'),
  ('2025-05', 'Acuan kebijakan', FALSE, 1220, 30, 'Penyesuaian Margin Lapak terhadap Ingub No. 2/2025 (12/05/2025)'),
  ('2025-06', 'Data Estimasi / Simulasi', TRUE, 1230, 28, 'Estimasi Interpolasi Historis (2025-06) — Data Simulasi WebGIS'),
  ('2025-07', 'Data Estimasi / Simulasi', TRUE, 1250, 25, 'Estimasi Interpolasi Historis (2025-07) — Data Simulasi WebGIS'),
  ('2025-08', 'Data Estimasi / Simulasi', TRUE, 1260, 26, 'Estimasi Interpolasi Historis (2025-08) — Data Simulasi WebGIS'),
  ('2025-09', 'Data Estimasi / Simulasi', TRUE, 1310, 24, 'Estimasi Interpolasi Historis (2025-09) — Data Simulasi WebGIS'),
  ('2025-10', 'Data Estimasi / Simulasi', TRUE, 1320, 22, 'Estimasi Interpolasi Historis (2025-10) — Data Simulasi WebGIS'),
  ('2025-11', 'Data Estimasi / Simulasi', TRUE, 1350, 21, 'Estimasi Interpolasi Historis (2025-11) — Data Simulasi WebGIS'),
  ('2025-12', 'Data Estimasi / Simulasi', TRUE, 1360, 19, 'Estimasi Interpolasi Historis (2025-12) — Data Simulasi WebGIS'),
  ('2026-01', 'Data Estimasi / Simulasi', TRUE, 1380, 20, 'Estimasi Interpolasi Historis (2026-01) — Data Simulasi WebGIS'),
  ('2026-02', 'Data Estimasi / Simulasi', TRUE, 1400, 19, 'Estimasi Interpolasi Historis (2026-02) — Data Simulasi WebGIS'),
  ('2026-03', 'Data Estimasi / Simulasi', TRUE, 1450, 18, 'Estimasi Interpolasi Historis (2026-03) — Data Simulasi WebGIS'),
  ('2026-04', 'Data Estimasi / Simulasi', TRUE, 1520, 16, 'Estimasi Interpolasi Historis (2026-04) — Data Simulasi WebGIS'),
  ('2026-05', 'Data Estimasi / Simulasi', TRUE, 1600, 14, 'Estimasi Interpolasi Historis (2026-05) — Data Simulasi WebGIS'),
  ('2026-06', 'Data Estimasi / Simulasi', TRUE, 1630, 16, 'Estimasi Interpolasi Historis (2026-06) — Data Simulasi WebGIS'),
  ('2026-07', 'Data Estimasi / Simulasi', TRUE, 1640, 14, 'Estimasi Interpolasi Historis (2026-07) — Data Simulasi WebGIS'),
  ('2026-08', 'Data Estimasi / Simulasi', TRUE, 1660, 15, 'Estimasi Interpolasi Historis (2026-08) — Data Simulasi WebGIS'),
  ('2026-09', 'Data Estimasi / Simulasi', TRUE, 1700, 15, 'Estimasi Interpolasi Historis (2026-09) — Data Simulasi WebGIS'),
  ('2026-10', 'Data Estimasi / Simulasi', TRUE, 1700, 14, 'Estimasi Interpolasi Historis (2026-10) — Data Simulasi WebGIS'),
  ('2026-11', 'Data Estimasi / Simulasi', TRUE, 1720, 14, 'Estimasi Interpolasi Historis (2026-11) — Data Simulasi WebGIS'),
  ('2026-12', 'Data Survei Lapak', FALSE, 1750, 14, 'Data Referensi Harga Beli Lapak Pengumpul (2026-12)')
) AS v(kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
WHERE t.nama_lokasi='Lapak Singkong Gunung Balak'
ON CONFLICT (titik_id, kode_periode) DO NOTHING;

INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
SELECT t.id, v.kode_periode, v.jenis_data, v.is_dummy, v.harga_beli, v.rafaksi_persen, v.sumber_data
FROM titik_sentra_ubikayu t, (VALUES
  ('2023-01', 'Data Estimasi / Simulasi', TRUE, 1220, 14, 'Estimasi Interpolasi Historis (2023-01) — Data Simulasi WebGIS'),
  ('2023-02', 'Data Estimasi / Simulasi', TRUE, 1250, 14, 'Estimasi Interpolasi Historis (2023-02) — Data Simulasi WebGIS'),
  ('2023-03', 'Data Estimasi / Simulasi', TRUE, 1260, 15, 'Estimasi Interpolasi Historis (2023-03) — Data Simulasi WebGIS'),
  ('2023-04', 'Data Estimasi / Simulasi', TRUE, 1290, 15, 'Estimasi Interpolasi Historis (2023-04) — Data Simulasi WebGIS'),
  ('2023-05', 'Data Estimasi / Simulasi', TRUE, 1320, 14, 'Estimasi Interpolasi Historis (2023-05) — Data Simulasi WebGIS'),
  ('2023-06', 'Data Estimasi / Simulasi', TRUE, 1350, 15, 'Estimasi Interpolasi Historis (2023-06) — Data Simulasi WebGIS'),
  ('2023-07', 'Data Estimasi / Simulasi', TRUE, 1370, 13, 'Estimasi Interpolasi Historis (2023-07) — Data Simulasi WebGIS'),
  ('2023-08', 'Data Estimasi / Simulasi', TRUE, 1390, 15, 'Estimasi Interpolasi Historis (2023-08) — Data Simulasi WebGIS'),
  ('2023-09', 'Data Estimasi / Simulasi', TRUE, 1350, 15, 'Estimasi Interpolasi Historis (2023-09) — Data Simulasi WebGIS'),
  ('2023-10', 'Data Estimasi / Simulasi', TRUE, 1350, 15, 'Estimasi Interpolasi Historis (2023-10) — Data Simulasi WebGIS'),
  ('2023-11', 'Data Estimasi / Simulasi', TRUE, 1330, 17, 'Estimasi Interpolasi Historis (2023-11) — Data Simulasi WebGIS'),
  ('2023-12', 'Data Estimasi / Simulasi', TRUE, 1300, 17, 'Estimasi Interpolasi Historis (2023-12) — Data Simulasi WebGIS'),
  ('2024-01', 'Data Estimasi / Simulasi', TRUE, 1300, 17, 'Estimasi Interpolasi Historis (2024-01) — Data Simulasi WebGIS'),
  ('2024-02', 'Data Estimasi / Simulasi', TRUE, 1270, 18, 'Estimasi Interpolasi Historis (2024-02) — Data Simulasi WebGIS'),
  ('2024-03', 'Data Estimasi / Simulasi', TRUE, 1260, 18, 'Estimasi Interpolasi Historis (2024-03) — Data Simulasi WebGIS'),
  ('2024-04', 'Data Estimasi / Simulasi', TRUE, 1230, 18, 'Estimasi Interpolasi Historis (2024-04) — Data Simulasi WebGIS'),
  ('2024-05', 'Data Estimasi / Simulasi', TRUE, 1220, 19, 'Estimasi Interpolasi Historis (2024-05) — Data Simulasi WebGIS'),
  ('2024-06', 'Data Estimasi / Simulasi', TRUE, 1190, 20, 'Estimasi Interpolasi Historis (2024-06) — Data Simulasi WebGIS'),
  ('2024-07', 'Data Estimasi / Simulasi', TRUE, 1170, 19, 'Estimasi Interpolasi Historis (2024-07) — Data Simulasi WebGIS'),
  ('2024-08', 'Data Estimasi / Simulasi', TRUE, 1150, 21, 'Estimasi Interpolasi Historis (2024-08) — Data Simulasi WebGIS'),
  ('2024-09', 'Data Estimasi / Simulasi', TRUE, 1120, 21, 'Estimasi Interpolasi Historis (2024-09) — Data Simulasi WebGIS'),
  ('2024-10', 'Data Estimasi / Simulasi', TRUE, 1080, 24, 'Estimasi Interpolasi Historis (2024-10) — Data Simulasi WebGIS'),
  ('2024-11', 'Data Estimasi / Simulasi', TRUE, 1080, 23, 'Estimasi Interpolasi Historis (2024-11) — Data Simulasi WebGIS'),
  ('2024-12', 'Acuan kebijakan', FALSE, 1250, 17, 'Penyesuaian Margin Lapak terhadap Acuan Pemprov Lampung (23/12/2024)'),
  ('2025-01', 'Data Estimasi / Simulasi', TRUE, 1230, 18, 'Estimasi Interpolasi Historis (2025-01) — Data Simulasi WebGIS'),
  ('2025-02', 'Data Estimasi / Simulasi', TRUE, 1230, 21, 'Estimasi Interpolasi Historis (2025-02) — Data Simulasi WebGIS'),
  ('2025-03', 'Data Estimasi / Simulasi', TRUE, 1190, 25, 'Estimasi Interpolasi Historis (2025-03) — Data Simulasi WebGIS'),
  ('2025-04', 'Data Estimasi / Simulasi', TRUE, 1210, 29, 'Estimasi Interpolasi Historis (2025-04) — Data Simulasi WebGIS'),
  ('2025-05', 'Acuan kebijakan', FALSE, 1200, 30, 'Penyesuaian Margin Lapak terhadap Ingub No. 2/2025 (12/05/2025)'),
  ('2025-06', 'Data Estimasi / Simulasi', TRUE, 1210, 29, 'Estimasi Interpolasi Historis (2025-06) — Data Simulasi WebGIS'),
  ('2025-07', 'Data Estimasi / Simulasi', TRUE, 1230, 26, 'Estimasi Interpolasi Historis (2025-07) — Data Simulasi WebGIS'),
  ('2025-08', 'Data Estimasi / Simulasi', TRUE, 1240, 27, 'Estimasi Interpolasi Historis (2025-08) — Data Simulasi WebGIS'),
  ('2025-09', 'Data Estimasi / Simulasi', TRUE, 1280, 25, 'Estimasi Interpolasi Historis (2025-09) — Data Simulasi WebGIS'),
  ('2025-10', 'Data Estimasi / Simulasi', TRUE, 1300, 23, 'Estimasi Interpolasi Historis (2025-10) — Data Simulasi WebGIS'),
  ('2025-11', 'Data Estimasi / Simulasi', TRUE, 1330, 22, 'Estimasi Interpolasi Historis (2025-11) — Data Simulasi WebGIS'),
  ('2025-12', 'Data Estimasi / Simulasi', TRUE, 1340, 20, 'Estimasi Interpolasi Historis (2025-12) — Data Simulasi WebGIS'),
  ('2026-01', 'Data Estimasi / Simulasi', TRUE, 1350, 21, 'Estimasi Interpolasi Historis (2026-01) — Data Simulasi WebGIS'),
  ('2026-02', 'Data Estimasi / Simulasi', TRUE, 1370, 20, 'Estimasi Interpolasi Historis (2026-02) — Data Simulasi WebGIS'),
  ('2026-03', 'Data Estimasi / Simulasi', TRUE, 1430, 19, 'Estimasi Interpolasi Historis (2026-03) — Data Simulasi WebGIS'),
  ('2026-04', 'Data Estimasi / Simulasi', TRUE, 1500, 17, 'Estimasi Interpolasi Historis (2026-04) — Data Simulasi WebGIS'),
  ('2026-05', 'Data Estimasi / Simulasi', TRUE, 1580, 15, 'Estimasi Interpolasi Historis (2026-05) — Data Simulasi WebGIS'),
  ('2026-06', 'Data Estimasi / Simulasi', TRUE, 1600, 17, 'Estimasi Interpolasi Historis (2026-06) — Data Simulasi WebGIS'),
  ('2026-07', 'Data Estimasi / Simulasi', TRUE, 1610, 15, 'Estimasi Interpolasi Historis (2026-07) — Data Simulasi WebGIS'),
  ('2026-08', 'Data Estimasi / Simulasi', TRUE, 1630, 16, 'Estimasi Interpolasi Historis (2026-08) — Data Simulasi WebGIS'),
  ('2026-09', 'Data Estimasi / Simulasi', TRUE, 1670, 16, 'Estimasi Interpolasi Historis (2026-09) — Data Simulasi WebGIS'),
  ('2026-10', 'Data Estimasi / Simulasi', TRUE, 1670, 15, 'Estimasi Interpolasi Historis (2026-10) — Data Simulasi WebGIS'),
  ('2026-11', 'Data Estimasi / Simulasi', TRUE, 1690, 15, 'Estimasi Interpolasi Historis (2026-11) — Data Simulasi WebGIS'),
  ('2026-12', 'Data Survei Lapak', FALSE, 1720, 15, 'Data Referensi Harga Beli Lapak Pengumpul (2026-12)')
) AS v(kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
WHERE t.nama_lokasi='Timbangan Sahabat Tani Nusantara'
ON CONFLICT (titik_id, kode_periode) DO NOTHING;

COMMIT;
