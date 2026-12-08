<?php
declare(strict_types=1);

/** GET /api/direktori - direktori 25 pabrik tapioka. */
final class DirektoriHandler
{
    public static function handle(string $method, ?int $id): void
    {
        if ($method !== 'GET') {
            Http::error('Metode tidak didukung.', 405);
        }
        $rows = Database::pdo()->query(
            'SELECT kode_pabrik, kabupaten, kecamatan, nama_perusahaan,
                    lokasi_unit AS lokasi, status_operasional AS status, sumber_verifikasi AS sumber,
                    latitude, longitude, keyakinan_lokasi, sumber_koordinat, siap_impor
             FROM direktori_pabrik ORDER BY kode_pabrik'
        )->fetchAll();
        foreach ($rows as &$r) {
            $r['latitude']  = $r['latitude']  !== null ? (float) $r['latitude']  : null;
            $r['longitude'] = $r['longitude'] !== null ? (float) $r['longitude'] : null;
        }
        Http::json(['storage_mode' => 'postgres', 'data' => $rows]);
    }
}
