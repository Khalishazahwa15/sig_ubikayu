<?php
declare(strict_types=1);

/** GET/POST /api/periode */
final class PeriodeHandler
{
    public static function handle(string $method, ?int $id): void
    {
        if ($method === 'GET') {
            Http::json(['storage_mode' => 'postgres', 'periods' => Pricing::periods()]);
        }
        if ($method === 'POST') {
            self::create(Http::input());
        }
        Http::error('Metode tidak didukung.', 405);
    }

    private static function create(array $in): never
    {
        $code = trim((string) ($in['kode_periode'] ?? ''));
        $nama = trim((string) ($in['nama_periode'] ?? ''));
        if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $code) || $nama === '') {
            Http::error('kode_periode (format YYYY-MM) dan nama_periode wajib diisi!');
        }
        if ($code > Pricing::maxPeriode()) {
            Http::error('Periode masa depan (di atas ' . Pricing::maxPeriode() . ') tidak diperbolehkan!');
        }

        $hbInit = (float) ($in['harga_beli_awal'] ?? 2250);
        $rfInit = (float) ($in['rafaksi_awal'] ?? 15);
        if ($hbInit <= 0 || $rfInit < 0 || $rfInit > 100) {
            Http::error('Harga awal harus > 0 dan rafaksi 0-100%.');
        }
        $net = Pricing::net($hbInit, $rfInit);
        $tTinggi = ($in['threshold_tinggi'] ?? '') !== '' ? (float) $in['threshold_tinggi'] : round($net * 1.02);
        $tSedang = ($in['threshold_sedang'] ?? '') !== '' ? (float) $in['threshold_sedang'] : round($net * 0.98);
        $rp = fn(float $n) => number_format($n, 0, ',', '.');
        $sumber = trim((string) ($in['sumber_umum'] ?? '')) ?: 'Input Pengguna WebGIS';

        $period = [
            'kode_periode'    => $code,
            'tanggal_lengkap' => trim((string) ($in['tanggal_lengkap'] ?? '')) ?: $code,
            'nama_periode'    => $nama,
            'label_singkat'   => trim((string) ($in['label_singkat'] ?? '')) ?: $code,
            'tahun_bps'       => (string) ($in['tahun_bps'] ?? '2025'),
            'tahun_data'      => (string) ($in['tahun_data'] ?? ($in['tahun_bps'] ?? '2025')),
            'regulasi'        => trim((string) ($in['regulasi'] ?? '')) ?: $nama,
            'sumber_umum'     => $sumber,
            'threshold_tinggi' => $tTinggi,
            'threshold_sedang' => $tSedang,
            'catatan_tinggi'  => 'Harga Tinggi (≥ Rp ' . $rp($tTinggi) . '/Kg)',
            'catatan_sedang'  => 'Harga Sedang (Rp ' . $rp($tSedang) . ' – ' . $rp($tTinggi - 1) . '/Kg)',
            'catatan_rendah'  => 'Harga Rendah (< Rp ' . $rp($tSedang) . '/Kg)',
        ];

        $pdo = Database::pdo();
        $pdo->beginTransaction();
        try {
            $pdo->prepare(
                'INSERT INTO periode_harga
                   (kode_periode, tanggal_lengkap, nama_periode, label_singkat, tahun_bps, tahun_data, regulasi,
                    sumber_umum, threshold_tinggi, threshold_sedang, catatan_tinggi, catatan_sedang, catatan_rendah)
                 VALUES (:kode_periode, :tanggal_lengkap, :nama_periode, :label_singkat, :tahun_bps, :tahun_data, :regulasi,
                    :sumber_umum, :threshold_tinggi, :threshold_sedang, :catatan_tinggi, :catatan_sedang, :catatan_rendah)
                 ON CONFLICT (kode_periode) DO UPDATE SET
                    tanggal_lengkap = EXCLUDED.tanggal_lengkap, nama_periode = EXCLUDED.nama_periode,
                    label_singkat = EXCLUDED.label_singkat, tahun_bps = EXCLUDED.tahun_bps,
                    tahun_data = EXCLUDED.tahun_data, regulasi = EXCLUDED.regulasi,
                    sumber_umum = EXCLUDED.sumber_umum, threshold_tinggi = EXCLUDED.threshold_tinggi,
                    threshold_sedang = EXCLUDED.threshold_sedang, catatan_tinggi = EXCLUDED.catatan_tinggi,
                    catatan_sedang = EXCLUDED.catatan_sedang, catatan_rendah = EXCLUDED.catatan_rendah'
            )->execute($period);

            // Isi harga awal untuk semua titik yang belum punya data di periode ini.
            $pdo->prepare(
                "INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
                 SELECT id, :kode, 'Harga tercatat', FALSE, :hb, :rf, :sumber FROM titik_sentra_ubikayu
                 ON CONFLICT (titik_id, kode_periode) DO NOTHING"
            )->execute([':kode' => $code, ':hb' => $hbInit, ':rf' => $rfInit, ':sumber' => $sumber]);
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        Http::json([
            'message' => "Periode $code berhasil ditambahkan!",
            'storage_mode' => 'postgres',
            'period' => $period,
        ], 201);
    }
}
