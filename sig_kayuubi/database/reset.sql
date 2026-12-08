-- RESET: hapus semua tabel aplikasi agar schema.sql + seed.sql bisa dijalankan dari nol.
-- Pakai bila database Neon masih berisi versi lama (mis. kolom is_dummy tidak ada, periode cuma 3).
-- PERINGATAN: SEMUA data di tabel-tabel ini akan hilang.
-- Urutan menjalankan:  reset.sql  ->  schema.sql  ->  seed.sql

DROP FUNCTION IF EXISTS fn_potensi_perpindahan_pemasok(NUMERIC, VARCHAR);
DROP TABLE IF EXISTS harga_histori_ubikayu  CASCADE;
DROP TABLE IF EXISTS titik_sentra_ubikayu   CASCADE;
DROP TABLE IF EXISTS direktori_pabrik       CASCADE;
DROP TABLE IF EXISTS statistik_produksi     CASCADE;
DROP TABLE IF EXISTS periode_harga          CASCADE;
