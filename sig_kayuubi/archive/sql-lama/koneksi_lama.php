<?php
/**
 * ==============================================================================
 * KONEKSI BASIS DATA POSTGRESQL + POSTGIS (DENGAN FALLBACK DINAMIS GEOJSON)
 * ==============================================================================
 */

$db_host = '127.0.0.1';
$db_port = '5432';
$db_name = 'db_ubikayu_lampung';
$db_user = 'postgres';
$db_pass = 'postgres'; // Sesuaikan jika password postgres di Laragon berbeda (misal: 'root', 'password', atau kosong '')

$pdo = null;
$usePostgres = false;

try {
    $dsn = "pgsql:host={$db_host};port={$db_port};dbname={$db_name};";
    $pdo = new PDO($dsn, $db_user, $db_pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_TIMEOUT => 2
    ]);

    // Verifikasi ekstensi PostGIS
    $stmt = $pdo->query("SELECT postgis_version()");
    if ($stmt && $stmt->fetch()) {
        // Pakai PostgreSQL hanya jika seluruh tabel skema sudah ada.
        // Jika belum (skema belum diimpor), otomatis pakai file GeoJSON/JSON lokal.
        $usePostgres = true;
        foreach (['titik_sentra_ubikayu', 'harga_histori_ubikayu', 'periode_harga', 'direktori_pabrik'] as $tbl) {
            $chk = $pdo->query("SELECT to_regclass('public.{$tbl}') IS NOT NULL AS ada")->fetch();
            if (!$chk || !$chk['ada']) { $usePostgres = false; break; }
        }
    }
} catch (Exception $e) {
    // Mode offline / fallback ke penyimpanan file GeoJSON lokal
    $usePostgres = false;
}
