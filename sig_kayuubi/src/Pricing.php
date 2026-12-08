<?php
declare(strict_types=1);

/** Rumus harga & klasifikasi warna. */
final class Pricing
{
    /** Harga bersih = harga beli x (1 - rafaksi/100). */
    public static function net(float $hargaBeli, float $rafaksiPersen): float
    {
        return round($hargaBeli * (1.0 - $rafaksiPersen / 100.0), 2);
    }

    public static function kelas(?float $hargaBersih, array $periode): string
    {
        if ($hargaBersih === null || $hargaBersih <= 0) {
            return 'Belum Ada Data (Abu-abu)';
        }
        if ($hargaBersih >= (float) $periode['threshold_tinggi']) {
            return 'Tinggi (Hijau)';
        }
        if ($hargaBersih >= (float) $periode['threshold_sedang']) {
            return 'Sedang (Kuning)';
        }
        return 'Rendah (Merah)';
    }

    /** Periode terbaru yang boleh diinput: bulan berjalan (WIB), minimal 2026-12. */
    public static function maxPeriode(): string
    {
        $now = (new DateTimeImmutable('now', new DateTimeZone('Asia/Jakarta')))->format('Y-m');
        return max($now, '2026-12');
    }

    /** Ambil semua periode, urut kode_periode, dengan threshold bertipe float. */
    public static function periods(): array
    {
        $rows = Database::pdo()->query('SELECT * FROM periode_harga ORDER BY kode_periode ASC')->fetchAll();
        foreach ($rows as &$r) {
            $r['threshold_tinggi'] = (float) $r['threshold_tinggi'];
            $r['threshold_sedang'] = (float) $r['threshold_sedang'];
        }
        return $rows;
    }

    /** Pilih periode: kode persis -> awalan (mis. "2026") -> periode terakhir. */
    public static function resolve(array $periods, string $requested): array
    {
        if (!$periods) {
            return [
                'kode_periode' => $requested ?: '2026-08', 'nama_periode' => $requested ?: '2026-08',
                'threshold_tinggi' => 1900.0, 'threshold_sedang' => 1750.0,
            ];
        }
        $requested = trim($requested);
        if ($requested === '') {
            return end($periods);
        }
        foreach ($periods as $p) {
            if ($p['kode_periode'] === $requested) return $p;
        }
        foreach ($periods as $p) {
            if (str_starts_with($p['kode_periode'], $requested)) return $p;
        }
        return end($periods);
    }
}
