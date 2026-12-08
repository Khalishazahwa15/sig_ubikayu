-- ==============================================================================
-- SKEMA BASIS DATA : WebGIS Ubi Kayu Lampung  (PostgreSQL 15+ / Neon + PostGIS)
-- ------------------------------------------------------------------------------
-- Aman dijalankan berulang kali (IF NOT EXISTS) - tidak menghapus data yang ada.
-- Urutan: jalankan schema.sql dulu, lalu seed.sql.
-- ==============================================================================

-- PostGIS (Neon mendukung penuh; dipasang ke schema public).
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Master periode harga (bulanan) + ambang klasifikasi warna ------------------
CREATE TABLE IF NOT EXISTS periode_harga (
    kode_periode     VARCHAR(20) PRIMARY KEY,          -- format YYYY-MM
    tanggal_lengkap  VARCHAR(20),                      -- format DD/MM/YYYY
    nama_periode     VARCHAR(200) NOT NULL,
    label_singkat    VARCHAR(50)  NOT NULL,
    tahun_bps        VARCHAR(10)  NOT NULL DEFAULT '2025',
    tahun_data       VARCHAR(10),
    regulasi         VARCHAR(255),
    sumber_umum      VARCHAR(255),
    threshold_tinggi NUMERIC(10,2) NOT NULL DEFAULT 1000,
    threshold_sedang NUMERIC(10,2) NOT NULL DEFAULT 945,
    catatan_tinggi   VARCHAR(200),
    catatan_sedang   VARCHAR(200),
    catatan_rendah   VARCHAR(200),
    created_at       TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Direktori pabrik tapioka --------------------------------------------------
CREATE TABLE IF NOT EXISTS direktori_pabrik (
    kode_pabrik        VARCHAR(30) PRIMARY KEY,
    kabupaten          VARCHAR(100) NOT NULL,
    kecamatan          VARCHAR(100),
    nama_perusahaan    VARCHAR(180) NOT NULL,
    lokasi_unit        VARCHAR(255),
    status_operasional VARCHAR(120),
    sumber_verifikasi  VARCHAR(255),
    latitude           NUMERIC(10,7),
    longitude          NUMERIC(10,7),
    keyakinan_lokasi   VARCHAR(40),
    sumber_koordinat   VARCHAR(500),
    siap_impor         VARCHAR(20) DEFAULT 'Belum'
);

-- 3. Titik sentra pembeli (pabrik / lapak) - HANYA data lokasi -----------------
--    Harga disimpan per periode di harga_histori_ubikayu.
CREATE TABLE IF NOT EXISTS titik_sentra_ubikayu (
    id               SERIAL PRIMARY KEY,
    kode_pabrik      VARCHAR(30),
    nama_lokasi      VARCHAR(180) NOT NULL,
    jenis_pembeli    VARCHAR(50)  NOT NULL
                     CHECK (jenis_pembeli IN ('Pabrik Tapioka', 'Lapak Pengumpul')),
    kabupaten        VARCHAR(100) NOT NULL,
    kecamatan        VARCHAR(100) NOT NULL DEFAULT '-',
    produksi_kab_ton NUMERIC(14,2) DEFAULT 0,
    keyakinan_lokasi VARCHAR(40),
    sumber_koordinat VARCHAR(500),
    latitude         NUMERIC(10,7) NOT NULL,
    longitude        NUMERIC(10,7) NOT NULL,
    geom             geometry(Point, 4326) GENERATED ALWAYS AS
                     (ST_SetSRID(ST_MakePoint(longitude::float8, latitude::float8), 4326)) STORED,
    updated_at       TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_titik_geom  ON titik_sentra_ubikayu USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_titik_jenis ON titik_sentra_ubikayu (jenis_pembeli);

-- 4. Riwayat harga per titik per periode ---------------------------------------
CREATE TABLE IF NOT EXISTS harga_histori_ubikayu (
    id             SERIAL PRIMARY KEY,
    titik_id       INT NOT NULL REFERENCES titik_sentra_ubikayu(id) ON DELETE CASCADE,
    kode_periode   VARCHAR(20) NOT NULL REFERENCES periode_harga(kode_periode) ON DELETE CASCADE,
    jenis_data     VARCHAR(80) NOT NULL DEFAULT 'Harga tercatat',
    is_dummy       BOOLEAN NOT NULL DEFAULT FALSE,
    harga_beli     NUMERIC(10,2) NOT NULL CHECK (harga_beli > 0),
    rafaksi_persen NUMERIC(5,2)  NOT NULL DEFAULT 0 CHECK (rafaksi_persen BETWEEN 0 AND 100),
    harga_bersih   NUMERIC(10,2) GENERATED ALWAYS AS
                   (ROUND(harga_beli * (1.0 - rafaksi_persen / 100.0), 2)) STORED,
    sumber_data    VARCHAR(500) DEFAULT 'Input Pengguna WebGIS',
    updated_at     TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (titik_id, kode_periode)
);
CREATE INDEX IF NOT EXISTS idx_histori_periode ON harga_histori_ubikayu (kode_periode);
CREATE INDEX IF NOT EXISTS idx_histori_titik   ON harga_histori_ubikayu (titik_id);

-- 5. Statistik produksi tambahan (CRUD dari menu Statistik) --------------------
CREATE TABLE IF NOT EXISTS statistik_produksi (
    id                   BIGSERIAL PRIMARY KEY,
    kabupaten            VARCHAR(100) NOT NULL,
    tahun                SMALLINT NOT NULL CHECK (tahun BETWEEN 1900 AND 2200),
    luas_panen_ha        NUMERIC(14,2) NOT NULL CHECK (luas_panen_ha > 0),
    produksi_ton         NUMERIC(16,2) NOT NULL CHECK (produksi_ton >= 0),
    produktivitas_ton_ha NUMERIC(10,3) GENERATED ALWAYS AS
                         (ROUND(produksi_ton / luas_panen_ha, 3)) STORED,
    updated_at           TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (kabupaten, tahun)
);

-- 6. Fungsi spasial: garis potensi perpindahan pemasok -------------------------
--    Dari tiap titik, cari tujuan dengan harga bersih lebih tinggi dalam radius
--    (km) dengan gradien keuntungan (selisih harga / jarak) terbesar.
DROP FUNCTION IF EXISTS fn_potensi_perpindahan_pemasok(NUMERIC, VARCHAR);
CREATE OR REPLACE FUNCTION fn_potensi_perpindahan_pemasok(
    p_max_radius_km NUMERIC DEFAULT 100.0,
    p_periode       VARCHAR DEFAULT '2026-05'
)
RETURNS TABLE (
    id_asal INT, nama_asal VARCHAR, jenis_asal VARCHAR, harga_bersih_asal NUMERIC,
    id_tujuan INT, nama_tujuan VARCHAR, jenis_tujuan VARCHAR, harga_bersih_tujuan NUMERIC,
    selisih_harga_bersih NUMERIC, jarak_km NUMERIC, gradien_keuntungan NUMERIC,
    geom geometry(LineString, 4326),
    geom_geojson TEXT
) AS $$
BEGIN
    RETURN QUERY
    WITH titik_periode AS (
        SELECT t.id, t.nama_lokasi, t.jenis_pembeli, t.geom, h.harga_bersih AS harga
        FROM titik_sentra_ubikayu t
        JOIN harga_histori_ubikayu h
          ON h.titik_id = t.id AND h.kode_periode = p_periode
        WHERE h.harga_bersih IS NOT NULL AND h.harga_bersih > 0
    ),
    kandidat AS (
        SELECT
            a.id AS id_asal, a.nama_lokasi AS nama_asal, a.jenis_pembeli AS jenis_asal,
            a.harga AS harga_asal,
            b.id AS id_tujuan, b.nama_lokasi AS nama_tujuan, b.jenis_pembeli AS jenis_tujuan,
            b.harga AS harga_tujuan,
            ROUND(b.harga - a.harga, 2) AS selisih,
            ROUND((ST_DistanceSphere(a.geom, b.geom) / 1000.0)::NUMERIC, 2) AS jarak,
            ROUND(((b.harga - a.harga) / GREATEST(ST_DistanceSphere(a.geom, b.geom) / 1000.0, 1.0))::NUMERIC, 3) AS gradien,
            ST_MakeLine(a.geom, b.geom) AS garis,
            ROW_NUMBER() OVER (
                PARTITION BY a.id
                ORDER BY (b.harga - a.harga) / GREATEST(ST_DistanceSphere(a.geom, b.geom) / 1000.0, 1.0) DESC
            ) AS peringkat
        FROM titik_periode a
        JOIN titik_periode b ON a.id <> b.id AND b.harga > a.harga
        WHERE ST_DWithin(a.geom::geography, b.geom::geography, p_max_radius_km * 1000.0)
    )
    SELECT k.id_asal, k.nama_asal, k.jenis_asal, k.harga_asal,
           k.id_tujuan, k.nama_tujuan, k.jenis_tujuan, k.harga_tujuan,
           k.selisih, k.jarak, k.gradien, k.garis, ST_AsGeoJSON(k.garis)
    FROM kandidat k
    WHERE k.peringkat = 1;
END;
$$ LANGUAGE plpgsql STABLE
SET search_path = public;

-- 7. Keamanan ---------------------------------------------------------------------
-- Aplikasi mengakses database langsung lewat PHP (role pemilik tabel). RLS diaktifkan
-- TANPA policy sebagai lapisan pengaman bila suatu saat Neon Data API / role lain dipakai;
-- role pemilik tetap bisa membaca/menulis seperti biasa.
ALTER TABLE periode_harga          ENABLE ROW LEVEL SECURITY;
ALTER TABLE direktori_pabrik       ENABLE ROW LEVEL SECURITY;
ALTER TABLE titik_sentra_ubikayu   ENABLE ROW LEVEL SECURITY;
ALTER TABLE harga_histori_ubikayu  ENABLE ROW LEVEL SECURITY;
ALTER TABLE statistik_produksi     ENABLE ROW LEVEL SECURITY;
