-- ==============================================================================
-- SKEMA BASIS DATA SPASIAL: db_ubikayu_lampung
-- Sistem Informasi Geografis Pemetaan Persebaran Harga Beli Bahan Baku 
-- dan Potensi Perpindahan Pemasok Ubi Kayu (Singkong) Provinsi Lampung
-- Referensi Data: BPS Lampung, Pemprov Lampung, Ingub No. 2/2025, & Berita Regional
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;

-- ------------------------------------------------------------------------------
-- 1. Tabel Poligon Batas Administrasi & Produksi Kabupaten (Choropleth BPS)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS kabupaten_produksi CASCADE;
CREATE TABLE kabupaten_produksi (
    id SERIAL PRIMARY KEY,
    kode_kab VARCHAR(10) UNIQUE NOT NULL,
    nama_kabupaten VARCHAR(100) NOT NULL,
    produksi_kab_ton NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    luas_panen_ha NUMERIC(12, 2) DEFAULT 0.00,
    produktivitas_ton_ha NUMERIC(6, 2) DEFAULT 0.00,
    sumber_data VARCHAR(150) DEFAULT 'BPS Provinsi Lampung (2025)',
    geom geometry(MultiPolygon, 4326) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_kabupaten_geom ON kabupaten_produksi USING GIST (geom);
CREATE INDEX idx_kabupaten_nama ON kabupaten_produksi(nama_kabupaten);

-- ------------------------------------------------------------------------------
-- 2. Tabel Jaringan Jalan Utama BIG (Rupa Bumi Indonesia Skala 1:50.000)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS jaringan_jalan CASCADE;
CREATE TABLE jaringan_jalan (
    id SERIAL PRIMARY KEY,
    nama_ruas VARCHAR(150),
    fungsi_jalan VARCHAR(50),
    panjang_km NUMERIC(8, 2),
    sumber_data VARCHAR(150) DEFAULT 'Peta RBI Skala 1:50.000 Badan Informasi Geospasial (BIG)',
    geom geometry(MultiLineString, 4326) NOT NULL
);

CREATE INDEX idx_jalan_geom ON jaringan_jalan USING GIST (geom);

-- ------------------------------------------------------------------------------
-- 3. Tabel Master Periode Harga & Parameter Klasifikasi
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS harga_histori_ubikayu CASCADE;
DROP TABLE IF EXISTS periode_harga CASCADE;
CREATE TABLE periode_harga (
    kode_periode VARCHAR(20) PRIMARY KEY, -- Format YYYY-MM: '2024-12', '2025-05', '2026-05'
    tanggal_lengkap VARCHAR(20),          -- Format DD/MM/YYYY
    nama_periode VARCHAR(150) NOT NULL,
    label_singkat VARCHAR(50) NOT NULL,
    tahun_bps VARCHAR(10) NOT NULL DEFAULT '2025',
    regulasi VARCHAR(200),
    sumber_umum VARCHAR(255),
    threshold_tinggi NUMERIC(10, 2) NOT NULL DEFAULT 1000,
    threshold_sedang NUMERIC(10, 2) NOT NULL DEFAULT 945,
    catatan_tinggi VARCHAR(150),
    catatan_sedang VARCHAR(150),
    catatan_rendah VARCHAR(150),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO periode_harga
(kode_periode, tanggal_lengkap, nama_periode, label_singkat, tahun_bps, regulasi, sumber_umum, threshold_tinggi, threshold_sedang, catatan_tinggi, catatan_sedang, catatan_rendah)
VALUES
('2024-12', '23/12/2024', 'Desember 2024 (Keputusan Bersama Pemprov)', 'Des 2024', '2024', 'Keputusan Bersama 23/12/2024 (Pemprov, 24 Pabrik & Petani)', 'Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera', 1190, 1050, 'Sesuai Keputusan Bersama (≥ Rp 1.190/Kg)', 'Mendekati Acuan (Rp 1.050 – 1.189/Kg)', 'Di bawah Acuan (< Rp 1.050/Kg)'),
('2025-05', '12/05/2025', 'Mei 2025 (Ingub Lampung No. 2/2025)', 'Mei 2025', '2025', 'Ingub Lampung No. 2/2025 (Rp 1.350/kg, Rafaksi Maks. 30%)', 'CNN Indonesia (12/05/2025) & Pemprov Lampung (Ingub No. 2/2025)', 1000, 945, 'Di atas Acuan Ingub (≥ Rp 1.000/Kg)', 'Sesuai Acuan Ingub 2/2025 (Rp 945 – 999/Kg)', 'Di bawah Acuan Ingub (< Rp 945/Kg)'),
('2026-05', '21/05/2026', 'Mei 2026 (Harga Tercatat Berita)', 'Mei 2026', '2025', 'Pemantauan Berita Regional (Helo Indonesia & Kupas Tuntas)', 'Helo Indonesia (21/05/2026) & Kupas Tuntas (22/05/2026)', 1700, 1450, 'Harga Tercatat Tinggi (≥ Rp 1.700/Kg)', 'Harga Sedang (Rp 1.450 – 1.699/Kg)', 'Harga Tercatat Rendah (< Rp 1.450/Kg)');

-- ------------------------------------------------------------------------------
-- 4. Tabel Direktori Pabrik Pengolahan Tapioka (25 Pabrik di 5 Kabupaten Target)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS direktori_pabrik CASCADE;
CREATE TABLE direktori_pabrik (
    kode_pabrik VARCHAR(30) PRIMARY KEY,
    kabupaten VARCHAR(100) NOT NULL,
    kecamatan VARCHAR(100),
    nama_perusahaan VARCHAR(180) NOT NULL,
    lokasi_unit VARCHAR(180),
    status_operasional VARCHAR(100),
    sumber_verifikasi VARCHAR(200),
    latitude NUMERIC(10, 7),
    longitude NUMERIC(10, 7),
    keyakinan_lokasi VARCHAR(40),
    sumber_koordinat VARCHAR(255),
    siap_impor VARCHAR(20) DEFAULT 'Belum'
);

INSERT INTO direktori_pabrik (kode_pabrik, kabupaten, kecamatan, nama_perusahaan, lokasi_unit, status_operasional, sumber_verifikasi, latitude, longitude, keyakinan_lokasi, sumber_koordinat, siap_impor) VALUES
('PBR-LMT-01', 'Lampung Tengah', 'Terbanggi Besar', 'PT Budi Starch & Sweetener Tbk (Unit 1, 2, 3)', 'Kabupaten Lampung Tengah', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', -4.8745362, 105.1767816, 'Tinggi', 'https://maps.google.com/?cid=7991548425816553347', 'Ya'),
('PBR-LMT-02', 'Lampung Tengah', 'Terbanggi Besar', 'PT Umas Jaya Agrotama', 'Kec. Terbanggi Besar, Lampung Tengah', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', -4.8241127, 105.2300220, 'Tinggi', 'https://maps.google.com/?cid=6684606529925851115', 'Ya'),
('PBR-LMT-03', 'Lampung Tengah', 'Bumi Nabung', 'PT Florindo Makmur (Unit 1 & 2)', 'Kabupaten Lampung Tengah', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', -4.7050023, 105.5742714, 'Tinggi', 'https://maps.google.com/?cid=7068376928351714117', 'Ya'),
('PBR-LMT-04', 'Lampung Utara', 'Kotabumi Utara', 'PT Teguhwibawa Bhakti Persada', 'Kali Cinta, Kotabumi Utara (dikoreksi dari Lamteng)', 'Aktif / Terdaftar Ingub 2/2025', 'IDN Times Lampung & Rilis Pemprov (2025)', -4.7976243, 104.9008442, 'Sedang', 'https://maps.google.com/?cid=11596890260461626517', 'Ya'),
('PBR-LMT-05', 'Lampung Tengah', 'Way Pengubuan', 'PT Tedco Agri Makmur', 'Kabupaten Lampung Tengah', 'Aktif / Direktori Industri', 'Direktori Industri & Rilis Pemprov Lampung', -4.8839730, 105.1190409, 'Sedang', 'https://maps.google.com/?cid=6526141624978596060', 'Ya'),
('PBR-LMT-06', 'Lampung Tengah', 'Seputih Banyak', 'PT Mitra Pati Mas', 'Kabupaten Lampung Tengah', 'Aktif / Direktori Industri', 'Direktori Industri & Rilis Pemprov Lampung', -4.8576410, 105.4218194, 'Sedang', 'https://maps.google.com/?cid=7647394256934973240', 'Ya'),
('PBR-LMT-07', 'Lampung Tengah', 'Bandar Mataram', 'PT Hamparan Bumi Mas Abadi', 'Kabupaten Lampung Tengah', 'Aktif / Direktori Industri', 'Direktori Industri & Rilis Pemprov Lampung', -4.6902954, 105.3774624, 'Tinggi', 'https://maps.google.com/?cid=16834571996709373121', 'Ya'),
('PBR-LMT-08', 'Lampung Tengah', 'Bandar Mataram', 'PT Sinar Agro Semesta (Unit Lamteng)', 'Kabupaten Lampung Tengah', 'Aktif / Direktori Industri', 'Direktori Industri & Rilis Pemprov Lampung', -4.7092857, 105.4897386, 'Sedang', 'https://maps.google.com/?cid=13335194817708760368', 'Ya'),
('PBR-LMT-09', 'Lampung Tengah', NULL, 'PT Satya Mandala Pratama (Unit Lamteng)', 'Kabupaten Lampung Tengah', 'Aktif / Direktori Industri', 'Direktori Industri & Rilis Pemprov Lampung', NULL, NULL, 'Belum ditemukan', NULL, 'Belum'),
('PBR-LMT-10', 'Lampung Tengah', NULL, 'CV Gunung Mas Putra Kencana', 'Kabupaten Lampung Tengah', 'Aktif / Direktori Industri', 'Direktori Industri & Rilis Pemprov Lampung', NULL, NULL, 'Belum ditemukan', NULL, 'Belum'),
('PBR-LTM-01', 'Lampung Timur', 'Labuhan Ratu', 'PT Budi Starch & Sweetener Tbk (Unit Lamtim)', 'Kec. Labuhan Ratu, Lampung Timur', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & CNN Indonesia (2025)', -5.1123592, 105.6674983, 'Sedang', 'https://maps.google.com/?cid=3518148365480354651', 'Ya'),
('PBR-LTM-02', 'Lampung Timur', 'Raman Utara', 'CV Way Raman', 'Desa Raman Endra, Lampung Timur', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & CNN Indonesia (2025)', -4.9511536, 105.4384387, 'Tinggi', 'https://maps.google.com/?cid=9068711605278255993', 'Ya'),
('PBR-LTM-03', 'Lampung Timur', 'Purbolinggo', 'CV Lautan Intan', 'Kabupaten Lampung Timur', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung (2025)', -4.9785529, 105.4729700, 'Tinggi', 'https://maps.google.com/?cid=6541771040115589208', 'Ya'),
('PBR-LTM-04', 'Lampung Timur', 'Purbolinggo', 'PR Muara Jaya', 'Kabupaten Lampung Timur', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung (2025)', -4.9980040, 105.5423030, 'Tinggi', 'https://maps.google.com/?cid=6879130257843263741', 'Ya'),
('PBR-LTM-05', 'Lampung Timur', 'Way Bungur', 'PT Sungai Bungur Indo Perkasa', 'Kabupaten Lampung Timur', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung (2025)', -4.9003390, 105.5415391, 'Tinggi', 'https://maps.google.com/?cid=725167953005381293', 'Ya'),
('PBR-LTM-06', 'Lampung Timur', 'Batanghari Nuban', 'Berjaya Tapioka (Unit Lamtim)', 'Kabupaten Lampung Timur', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung (2025)', -5.0024409, 105.3805571, 'Tinggi', 'https://maps.google.com/?cid=2748454674504284266', 'Ya'),
('PBR-LMU-01', 'Lampung Utara', 'Sungkai Selatan', 'PT Budi Starch & Sweetener Tbk (Unit 1 & 2)', 'Gedung Ketapang & Pakuon Agung, Lampura', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', -4.7086945, 104.7777915, 'Sedang', 'https://maps.google.com/?cid=16817698529410213052', 'Ya'),
('PBR-LMU-02', 'Lampung Utara', NULL, 'PT Florindo Makmur (Unit Lampura)', 'Kabupaten Lampung Utara', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', NULL, NULL, 'Belum ditemukan', NULL, 'Belum'),
('PBR-LMU-03', 'Lampung Utara', 'Abung Timur', 'PT Samudera Intan Tapioka', 'Kotabumi, Lampung Utara', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', -4.7243911, 104.9119730, 'Rendah', 'https://maps.google.com/?cid=15753117211736667098', 'Ya'),
('PBR-LMU-04', 'Lampung Utara', 'Muara Sungkai', 'PT Surya Intan Tapioka', 'Kabupaten Lampung Utara', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung (2025)', -4.6211896, 104.9799786, 'Rendah', 'https://maps.google.com/?cid=6142222459838004874', 'Ya'),
('PBR-LMU-05', 'Lampung Utara', NULL, 'Jaya Abadi Tapioka', 'Kabupaten Lampung Utara', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung (2025)', NULL, NULL, 'Belum ditemukan', NULL, 'Belum'),
('PBR-LMU-06', 'Lampung Utara', 'Muara Sungkai', 'PT Bali Bunga Sari', 'Banjar Negeri, Lampung Utara', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung (2025)', -4.6211896, 104.9799786, 'Sedang', 'Google Maps (titik Banjar Negeri yang sama dengan PBR-LMU-04)', 'Ya'),
('PBR-TBA-01', 'Tulang Bawang', 'Banjar Margo', 'PT Budi Starch & Sweetener Tbk (Unit Tuba)', 'Desa Bujuk Agung, Tulang Bawang', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', -4.2274586, 105.2637378, 'Sedang', 'https://maps.google.com/?cid=7007640600761528963', 'Ya'),
('PBR-TBA-02', 'Tulang Bawang', NULL, 'PT Sinar Agro Semesta (Unit Tuba)', 'Kabupaten Tulang Bawang', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', NULL, NULL, 'Belum ditemukan', NULL, 'Belum'),
('PBR-LMS-01', 'Lampung Selatan', NULL, 'PT Satya Mandala Pratama (Unit Lamsel)', 'Kabupaten Lampung Selatan', 'Aktif / Terdaftar Ingub 2/2025', 'Rilis Pemprov Lampung & RMOL Lampung (2025)', NULL, NULL, 'Belum ditemukan', NULL, 'Belum');

-- ------------------------------------------------------------------------------
-- 5. Tabel Titik Sentra Pembeli Ubi Kayu (19 Pabrik Terverifikasi Google Maps)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS titik_sentra_ubikayu CASCADE;
CREATE TABLE titik_sentra_ubikayu (
    id SERIAL PRIMARY KEY,
    kode_pabrik VARCHAR(30),
    nama_lokasi VARCHAR(150) NOT NULL,
    jenis_pembeli VARCHAR(50) NOT NULL CHECK (jenis_pembeli IN ('Pabrik Tapioka', 'Lapak Pengumpul')),
    kabupaten VARCHAR(100) NOT NULL,
    kecamatan VARCHAR(100) NOT NULL,
    produksi_kab_ton NUMERIC(14, 2) DEFAULT 0.00,
    keyakinan_lokasi VARCHAR(40),
    sumber_koordinat VARCHAR(255),
    harga_beli NUMERIC(10, 2) CHECK (harga_beli IS NULL OR harga_beli > 0),
    rafaksi_persen NUMERIC(5, 2) DEFAULT 0.00 CHECK (rafaksi_persen IS NULL OR (rafaksi_persen >= 0 AND rafaksi_persen <= 100)),
    harga_bersih NUMERIC(10, 2) GENERATED ALWAYS AS (
        CASE
            WHEN harga_beli IS NULL THEN NULL
            ELSE ROUND((harga_beli * (1.0 - (COALESCE(rafaksi_persen, 0) / 100.0))), 2)
        END
    ) STORED,
    sumber_data VARCHAR(255),
    latitude NUMERIC(10, 7) NOT NULL,
    longitude NUMERIC(10, 7) NOT NULL,
    geom geometry(Point, 4326) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_titik_sentra_geom ON titik_sentra_ubikayu USING GIST (geom);
CREATE INDEX idx_titik_sentra_jenis ON titik_sentra_ubikayu(jenis_pembeli);
CREATE INDEX idx_titik_sentra_harga ON titik_sentra_ubikayu(harga_bersih);

CREATE OR REPLACE FUNCTION trg_update_geom_from_latlon()
RETURNS TRIGGER AS $$
BEGIN
    NEW.geom := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_geom
BEFORE INSERT OR UPDATE OF latitude, longitude ON titik_sentra_ubikayu
FOR EACH ROW EXECUTE FUNCTION trg_update_geom_from_latlon();

-- ------------------------------------------------------------------------------
-- 6. Tabel Riwayat Harga Multi-Periode (2024-12, 2025-05, 2026-05, dst.)
-- ------------------------------------------------------------------------------
CREATE TABLE harga_histori_ubikayu (
    id SERIAL PRIMARY KEY,
    titik_id INT NOT NULL REFERENCES titik_sentra_ubikayu(id) ON DELETE CASCADE,
    kode_periode VARCHAR(20) NOT NULL REFERENCES periode_harga(kode_periode) ON DELETE CASCADE,
    jenis_data VARCHAR(60) NOT NULL DEFAULT 'Harga tercatat', -- 'Acuan kebijakan' | 'Harga tercatat (berita)' | 'Data Estimasi / Simulasi'
    is_dummy BOOLEAN NOT NULL DEFAULT FALSE,
    harga_beli NUMERIC(10, 2) NOT NULL CHECK (harga_beli > 0),
    rafaksi_persen NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (rafaksi_persen >= 0 AND rafaksi_persen <= 100),
    harga_bersih NUMERIC(10, 2) GENERATED ALWAYS AS (
        ROUND((harga_beli * (1.0 - (rafaksi_persen / 100.0))), 2)
    ) STORED,
    sumber_data VARCHAR(500) DEFAULT 'Input Pengguna WebGIS',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(titik_id, kode_periode)
);

CREATE INDEX idx_histori_periode ON harga_histori_ubikayu(kode_periode);
CREATE INDEX idx_histori_titik ON harga_histori_ubikayu(titik_id);

-- ------------------------------------------------------------------------------
-- 7. Fungsi Spasial Dinamis Multi-Periode: Garis Panah Perpindahan Pemasok
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_potensi_perpindahan_pemasok(
    p_max_radius_km NUMERIC DEFAULT 100.0,
    p_periode VARCHAR DEFAULT '2026-05'
)
RETURNS TABLE (
    id_asal INT,
    nama_asal VARCHAR,
    jenis_asal VARCHAR,
    harga_bersih_asal NUMERIC,
    id_tujuan INT,
    nama_tujuan VARCHAR,
    jenis_tujuan VARCHAR,
    harga_bersih_tujuan NUMERIC,
    selisih_harga_bersih NUMERIC,
    jarak_km NUMERIC,
    gradien_keuntungan NUMERIC,
    geom geometry(LineString, 4326)
) AS $$
BEGIN
    RETURN QUERY
    WITH titik_periode AS (
        SELECT
            t.id,
            t.nama_lokasi,
            t.jenis_pembeli,
            t.geom,
            h.harga_bersih AS harga_bersih_efektif
        FROM titik_sentra_ubikayu t
        JOIN harga_histori_ubikayu h
            ON h.titik_id = t.id AND h.kode_periode = p_periode
        WHERE h.harga_bersih IS NOT NULL AND h.harga_bersih > 0
    ),
    rute_kandidat AS (
        SELECT 
            asal.id AS id_asal,
            asal.nama_lokasi AS nama_asal,
            asal.jenis_pembeli AS jenis_asal,
            asal.harga_bersih_efektif AS harga_bersih_asal,
            tujuan.id AS id_tujuan,
            tujuan.nama_lokasi AS nama_tujuan,
            tujuan.jenis_pembeli AS jenis_tujuan,
            tujuan.harga_bersih_efektif AS harga_bersih_tujuan,
            ROUND((tujuan.harga_bersih_efektif - asal.harga_bersih_efektif), 2) AS selisih_harga_bersih,
            ROUND((ST_DistanceSphere(asal.geom, tujuan.geom) / 1000.0)::NUMERIC, 2) AS jarak_km,
            ROUND(((tujuan.harga_bersih_efektif - asal.harga_bersih_efektif) / GREATEST((ST_DistanceSphere(asal.geom, tujuan.geom) / 1000.0), 1.0))::NUMERIC, 3) AS gradien_keuntungan,
            ST_MakeLine(asal.geom, tujuan.geom) AS geom,
            ROW_NUMBER() OVER (
                PARTITION BY asal.id 
                ORDER BY ((tujuan.harga_bersih_efektif - asal.harga_bersih_efektif) / GREATEST((ST_DistanceSphere(asal.geom, tujuan.geom) / 1000.0), 1.0)) DESC
            ) as rank_tujuan
        FROM titik_periode asal
        JOIN titik_periode tujuan 
            ON asal.id <> tujuan.id
            AND tujuan.harga_bersih_efektif > asal.harga_bersih_efektif
        WHERE ST_DWithin(asal.geom::geography, tujuan.geom::geography, p_max_radius_km * 1000.0)
    )
    SELECT 
        r.id_asal,
        r.nama_asal,
        r.jenis_asal,
        r.harga_bersih_asal,
        r.id_tujuan,
        r.nama_tujuan,
        r.jenis_tujuan,
        r.harga_bersih_tujuan,
        r.selisih_harga_bersih,
        r.jarak_km,
        r.gradien_keuntungan,
        r.geom
    FROM rute_kandidat r
    WHERE r.rank_tujuan = 1;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 8. Seed 19 Titik Pabrik Terverifikasi Google Maps + Riwayat Harga 3 Periode
-- ------------------------------------------------------------------------------
INSERT INTO titik_sentra_ubikayu
(kode_pabrik, nama_lokasi, kabupaten, kecamatan, jenis_pembeli, produksi_kab_ton, keyakinan_lokasi, sumber_koordinat, harga_beli, rafaksi_persen, sumber_data, latitude, longitude, geom)
SELECT
    d.kode_pabrik,
    d.nama_perusahaan,
    d.kabupaten,
    d.kecamatan,
    'Pabrik Tapioka',
    CASE d.kabupaten
        WHEN 'Lampung Tengah' THEN 2891618
        WHEN 'Lampung Timur' THEN 1939466
        WHEN 'Lampung Utara' THEN 829971
        WHEN 'Tulang Bawang' THEN 369414
        ELSE 0
    END,
    d.keyakinan_lokasi,
    d.sumber_koordinat,
    1350,
    30,
    'CNN Indonesia (12/05/2025) & Pemprov Lampung (Ingub No. 2/2025)',
    d.latitude,
    d.longitude,
    ST_SetSRID(ST_MakePoint(d.longitude, d.latitude), 4326)
FROM direktori_pabrik d
WHERE d.siap_impor = 'Ya';

-- Seed Periode 2024-12 (Keputusan Bersama 23/12/2024: Rp 1.400/kg, Rafaksi 15%, Bersih Rp 1.190/kg)
INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
SELECT id, '2024-12', 'Acuan kebijakan', 1400, 15,
    'Pemprov Lampung (Biro Adpim, 23/12/2024) & Mentari Sumatera'
FROM titik_sentra_ubikayu;

-- Seed Periode 2025-05 (Ingub Lampung No. 2/2025: Rp 1.350/kg, Rafaksi 30%, Bersih Rp 945/kg)
INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
SELECT id, '2025-05', 'Acuan kebijakan', 1350, 30,
    'CNN Indonesia (12/05/2025) & Pemprov Lampung (Ingub No. 2/2025)'
FROM titik_sentra_ubikayu;

-- Seed Periode 2026-05 (Hanya pabrik dengan harga tercatat di berita; pabrik lain NULL / Belum ada data)
INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
SELECT id, '2026-05', 'Harga tercatat (berita)', 1600, 15,
    'Helo Indonesia (21/05/2026) & Kupas Tuntas (22/05/2026) — Sinar Laut Kalicinta'
FROM titik_sentra_ubikayu WHERE kode_pabrik = 'PBR-LMT-04';

INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, harga_beli, rafaksi_persen, sumber_data)
SELECT id, '2026-05', 'Harga tercatat (berita)', 2050, 15,
    'Helo Indonesia (21/05/2026) & Kupas Tuntas (22/05/2026) — Muara Jaya Lampung Timur'
FROM titik_sentra_ubikayu WHERE kode_pabrik = 'PBR-LTM-04';
