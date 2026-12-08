<?php
declare(strict_types=1);

/** GET /api/kabupaten - poligon batas kabupaten + data produksi (berkas statis, tanpa database). */
final class KabupatenHandler
{
    public static function handle(string $method, ?int $id): void
    {
        $file = Geo::boundaryPath();
        if (!is_readable($file)) {
            Http::error('Berkas batas kabupaten tidak ditemukan.', 500);
        }
        header('Content-Type: application/geo+json; charset=utf-8');
        header('Cache-Control: public, max-age=3600');
        readfile($file);
        exit;
    }
}
