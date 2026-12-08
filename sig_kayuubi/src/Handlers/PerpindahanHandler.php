<?php
declare(strict_types=1);

/** GET /api/perpindahan-pemasok?period=YYYY-MM&max_radius_km=100 - garis panah potensi perpindahan pemasok. */
final class PerpindahanHandler
{
    public static function handle(string $method, ?int $id): void
    {
        if ($method !== 'GET') {
            Http::error('Metode tidak didukung.', 405);
        }
        $radius = isset($_GET['max_radius_km']) ? (float) $_GET['max_radius_km'] : 100.0;
        $radius = max(1.0, min($radius, 500.0));
        $periode = Pricing::resolve(Pricing::periods(), (string) ($_GET['period'] ?? ''));

        $stmt = Database::pdo()->prepare(
            'SELECT id_asal, nama_asal, jenis_asal, harga_bersih_asal, id_tujuan, nama_tujuan, jenis_tujuan,
                    harga_bersih_tujuan, selisih_harga_bersih, jarak_km, gradien_keuntungan,
                    geom_geojson AS geometry
             FROM fn_potensi_perpindahan_pemasok(CAST(:rad AS numeric), CAST(:periode AS varchar))'
        );
        $stmt->execute([':rad' => $radius, ':periode' => $periode['kode_periode']]);

        $features = [];
        foreach ($stmt->fetchAll() as $r) {
            $features[] = [
                'type' => 'Feature',
                'geometry' => json_decode($r['geometry'], true),
                'properties' => [
                    'id_asal' => (int) $r['id_asal'], 'nama_asal' => $r['nama_asal'], 'jenis_asal' => $r['jenis_asal'],
                    'harga_bersih_asal' => (float) $r['harga_bersih_asal'],
                    'id_tujuan' => (int) $r['id_tujuan'], 'nama_tujuan' => $r['nama_tujuan'], 'jenis_tujuan' => $r['jenis_tujuan'],
                    'harga_bersih_tujuan' => (float) $r['harga_bersih_tujuan'],
                    'selisih_harga_bersih' => (float) $r['selisih_harga_bersih'],
                    'jarak_km' => (float) $r['jarak_km'],
                    'gradien_keuntungan' => (float) $r['gradien_keuntungan'],
                ],
            ];
        }
        Http::json(['type' => 'FeatureCollection', 'features' => $features]);
    }
}
