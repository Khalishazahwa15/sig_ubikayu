<?php
declare(strict_types=1);

/** Utilitas geospasial ringan (tanpa ekstensi tambahan). */
final class Geo
{
    private static ?array $boundary = null;

    public static function boundaryPath(): string
    {
        return APP_ROOT . '/data/batas_kabupaten_lampung.geojson';
    }

    /** Fitur kabupaten yang memuat titik (lat, lng), atau null jika di luar Lampung. */
    public static function kabupatenAt(float $lat, float $lng): ?array
    {
        if (self::$boundary === null) {
            $json = is_readable(self::boundaryPath()) ? file_get_contents(self::boundaryPath()) : '';
            self::$boundary = json_decode($json ?: '{}', true) ?: ['features' => []];
        }
        $pt = [$lng, $lat];
        foreach (self::$boundary['features'] ?? [] as $feature) {
            $g = $feature['geometry'] ?? null;
            if (!$g) continue;
            if ($g['type'] === 'Polygon' && self::inPolygon($pt, $g['coordinates'])) return $feature;
            if ($g['type'] === 'MultiPolygon') {
                foreach ($g['coordinates'] as $poly) {
                    if (self::inPolygon($pt, $poly)) return $feature;
                }
            }
        }
        return null;
    }

    private static function inPolygon(array $pt, array $rings): bool
    {
        if (!$rings || !self::inRing($pt, $rings[0])) return false;
        for ($i = 1, $n = count($rings); $i < $n; $i++) {
            if (self::inRing($pt, $rings[$i])) return false; // berada di lubang
        }
        return true;
    }

    private static function inRing(array $pt, array $ring): bool
    {
        [$x, $y] = $pt;
        $inside = false;
        for ($i = 0, $n = count($ring), $j = $n - 1; $i < $n; $j = $i++) {
            [$xi, $yi] = $ring[$i];
            [$xj, $yj] = $ring[$j];
            if ((($yi > $y) !== ($yj > $y)) && ($x < ($xj - $xi) * ($y - $yi) / ($yj - $yi) + $xi)) {
                $inside = !$inside;
            }
        }
        return $inside;
    }
}
