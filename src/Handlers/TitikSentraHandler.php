<?php
declare(strict_types=1);

/** CRUD /api/titik-sentra[/{id}]?period=YYYY-MM */
final class TitikSentraHandler
{
    public static function handle(string $method, ?int $id): void
    {
        $in = $method === 'GET' ? [] : Http::input();
        $periods = Pricing::periods();
        $periode = Pricing::resolve($periods, (string) ($_GET['period'] ?? $in['periode'] ?? ''));

        match ($method) {
            'GET'    => self::list($periode),
            'POST'   => self::create($in, $periode),
            'PUT'    => self::update($id ?? (int) ($in['id'] ?? 0), $in, $periode),
            'DELETE' => self::delete($id ?? (int) ($in['id'] ?? 0)),
            default  => Http::error('Metode tidak didukung.', 405),
        };
    }

    private static function list(array $periode): never
    {
        $kode = $periode['kode_periode'];
        $stmt = Database::pdo()->prepare(
            'SELECT t.id, t.kode_pabrik, t.nama_lokasi, t.jenis_pembeli, t.kabupaten, t.kecamatan,
                    t.produksi_kab_ton, t.keyakinan_lokasi, t.sumber_koordinat, t.latitude, t.longitude,
                    h.harga_beli, h.rafaksi_persen, h.harga_bersih, h.jenis_data, h.is_dummy, h.sumber_data
             FROM titik_sentra_ubikayu t
             LEFT JOIN harga_histori_ubikayu h ON h.titik_id = t.id AND h.kode_periode = :periode
             ORDER BY t.id'
        );
        $stmt->execute([':periode' => $kode]);

        // Riwayat harga semua periode per titik: dipakai halaman Ringkasan (harga bulanan & perbandingan).
        $riwayat = [];
        $hist = Database::pdo()->query(
            'SELECT titik_id, kode_periode, harga_beli, rafaksi_persen, harga_bersih, jenis_data, is_dummy, sumber_data
             FROM harga_histori_ubikayu ORDER BY titik_id, kode_periode'
        );
        foreach ($hist->fetchAll() as $hr) {
            $riwayat[(int) $hr['titik_id']][$hr['kode_periode']] = [
                'harga_beli' => (float) $hr['harga_beli'],
                'rafaksi_persen' => (float) $hr['rafaksi_persen'],
                'harga_bersih' => $hr['harga_bersih'] !== null ? (float) $hr['harga_bersih'] : null,
                'jenis_data' => $hr['jenis_data'],
                'is_dummy' => (bool) $hr['is_dummy'],
                'sumber_data' => $hr['sumber_data'],
            ];
        }

        $features = [];
        foreach ($stmt->fetchAll() as $r) {
            $lat = (float) $r['latitude'];
            $lng = (float) $r['longitude'];
            $net = $r['harga_bersih'] !== null ? (float) $r['harga_bersih'] : null;
            $features[] = [
                'type' => 'Feature',
                'id' => (int) $r['id'],
                'geometry' => ['type' => 'Point', 'coordinates' => [$lng, $lat]],
                'properties' => [
                    'id' => (int) $r['id'],
                    'kode_pabrik' => $r['kode_pabrik'],
                    'nama_lokasi' => $r['nama_lokasi'],
                    'jenis_pembeli' => $r['jenis_pembeli'],
                    'kabupaten' => $r['kabupaten'],
                    'kecamatan' => $r['kecamatan'],
                    'produksi_kab_ton' => (float) $r['produksi_kab_ton'],
                    'keyakinan_lokasi' => $r['keyakinan_lokasi'],
                    'sumber_koordinat' => $r['sumber_koordinat'],
                    'lat' => $lat,
                    'lng' => $lng,
                    'periode_data' => $kode,
                    'harga_beli' => $r['harga_beli'] !== null ? (float) $r['harga_beli'] : null,
                    'rafaksi_persen' => $r['rafaksi_persen'] !== null ? (float) $r['rafaksi_persen'] : null,
                    'harga_bersih' => $net,
                    'jenis_data' => $r['jenis_data'] ?? 'Belum ada data',
                    'is_dummy' => (bool) $r['is_dummy'],
                    'sumber_data' => $r['sumber_data'] ?? 'Belum ada data harga tercatat pada periode ini',
                    'kelas_harga' => Pricing::kelas($net, $periode),
                    'riwayat_harga' => (object) ($riwayat[(int) $r['id']] ?? []),
                ],
            ];
        }
        Http::json(['type' => 'FeatureCollection', 'storage_mode' => 'postgres', 'periode' => $kode, 'features' => $features]);
    }

    private static function create(array $in, array $periode): never
    {
        $kode = $periode['kode_periode'];
        if ($kode > Pricing::maxPeriode()) {
            Http::error('Tidak dapat menambahkan data untuk periode masa depan (di atas ' . Pricing::maxPeriode() . ')!');
        }
        $nama   = trim((string) ($in['nama_lokasi'] ?? ''));
        $jenis  = trim((string) ($in['jenis_pembeli'] ?? ''));
        $kab    = trim((string) ($in['kabupaten'] ?? ''));
        $kec    = trim((string) ($in['kecamatan'] ?? '')) ?: '-';
        $hb     = (float) ($in['harga_beli'] ?? 0);
        $rf     = (float) ($in['rafaksi_persen'] ?? 0);
        $sumber = trim((string) ($in['sumber_data'] ?? '')) ?: 'Input Langsung Pengguna WebGIS';
        $hasCoord = isset($in['latitude'], $in['longitude']) && is_numeric($in['latitude']) && is_numeric($in['longitude']);

        if ($nama === '' || !in_array($jenis, ['Pabrik Tapioka', 'Lapak Pengumpul'], true) || $kab === '' || $hb <= 0 || !$hasCoord) {
            Http::error('Semua atribut wajib harus diisi dengan benar!');
        }
        if ($rf < 0 || $rf > 100) {
            Http::error('Rafaksi harus berada di antara 0 dan 100%.');
        }
        $lat = (float) $in['latitude'];
        $lng = (float) $in['longitude'];
        $kabFeature = Geo::kabupatenAt($lat, $lng);
        if (!$kabFeature) {
            Http::error('Koordinat lokasi berada di luar batas wilayah Provinsi Lampung!');
        }

        $pdo = Database::pdo();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO titik_sentra_ubikayu (nama_lokasi, jenis_pembeli, kabupaten, kecamatan, produksi_kab_ton, keyakinan_lokasi, sumber_koordinat, latitude, longitude, kode_pabrik)
                 VALUES (:nama, :jenis, :kab, :kec, :prod, :yakin, :sumberk, :lat, :lng, :kode)
                 RETURNING id'
            );
            $stmt->execute([
                ':nama' => $nama, ':jenis' => $jenis, ':kab' => $kab, ':kec' => $kec,
                // Produksi kabupaten diambil otomatis dari poligon wilayah tempat titik berada.
                ':prod' => (float) ($kabFeature['properties']['produksi_kab_ton'] ?? 0),
                ':yakin' => 'Input pengguna', ':sumberk' => 'Input pengguna WebGIS',
                ':lat' => $lat, ':lng' => $lng,
                ':kode' => trim((string) ($in['kode_pabrik'] ?? '')) ?: null,
            ]);
            $newId = (int) $stmt->fetchColumn();
            $pdo->prepare("UPDATE titik_sentra_ubikayu SET kode_pabrik = :k WHERE id = :id AND kode_pabrik IS NULL")
                ->execute([':k' => 'PBR-USR-' . str_pad((string) $newId, 2, '0', STR_PAD_LEFT), ':id' => $newId]);

            self::upsertHarga($newId, $kode, $hb, $rf, $sumber);
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        Http::json([
            'message' => "Titik sentra berhasil ditambahkan pada periode $kode!",
            'storage_mode' => 'postgres',
            'data' => [
                'id' => $newId, 'nama_lokasi' => $nama,
                'harga_beli' => $hb, 'rafaksi_persen' => $rf, 'harga_bersih' => Pricing::net($hb, $rf),
            ],
        ], 201);
    }

    private static function update(int $id, array $in, array $periode): never
    {
        if ($id <= 0) {
            Http::error('ID titik tidak valid.');
        }
        $kode = $periode['kode_periode'];
        $pdo = Database::pdo();

        $exists = $pdo->prepare('SELECT 1 FROM titik_sentra_ubikayu WHERE id = :id');
        $exists->execute([':id' => $id]);
        if (!$exists->fetchColumn()) {
            Http::error('Titik tidak ditemukan.', 404);
        }

        $hasHb = isset($in['harga_beli']) && is_numeric($in['harga_beli']);
        $hasRf = isset($in['rafaksi_persen']) && is_numeric($in['rafaksi_persen']);

        $pdo->beginTransaction();
        try {
            if (isset($in['nama_lokasi']) && trim((string) $in['nama_lokasi']) !== '') {
                $pdo->prepare('UPDATE titik_sentra_ubikayu SET nama_lokasi = :n, updated_at = now() WHERE id = :id')
                    ->execute([':n' => trim((string) $in['nama_lokasi']), ':id' => $id]);
            }
            if ($hasHb || $hasRf) {
                $cur = $pdo->prepare('SELECT harga_beli, rafaksi_persen, sumber_data FROM harga_histori_ubikayu WHERE titik_id = :id AND kode_periode = :p');
                $cur->execute([':id' => $id, ':p' => $kode]);
                $prev = $cur->fetch() ?: null;

                $hb = $hasHb ? (float) $in['harga_beli'] : (float) ($prev['harga_beli'] ?? 0);
                $rf = $hasRf ? (float) $in['rafaksi_persen'] : (float) ($prev['rafaksi_persen'] ?? 0);
                if ($hb <= 0 || $rf < 0 || $rf > 100) {
                    $pdo->rollBack();
                    Http::error('Harga beli harus > 0 dan rafaksi 0-100%.', 422);
                }
                $sumber = trim((string) ($in['sumber_data'] ?? '')) ?: ($prev['sumber_data'] ?? 'Update Pengguna WebGIS');
                self::upsertHarga($id, $kode, $hb, $rf, $sumber);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }

        Http::json(['message' => "Data periode $kode berhasil diperbarui!", 'storage_mode' => 'postgres', 'data' => ['id' => $id, 'kode_periode' => $kode]]);
    }

    private static function delete(int $id): never
    {
        if ($id <= 0) {
            Http::error('ID titik tidak valid.');
        }
        $stmt = Database::pdo()->prepare('DELETE FROM titik_sentra_ubikayu WHERE id = :id'); // riwayat ikut terhapus (CASCADE)
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() < 1) {
            Http::error('Titik tidak ditemukan.', 404);
        }
        Http::json(['message' => 'Titik dan seluruh riwayat harganya berhasil dihapus.', 'storage_mode' => 'postgres']);
    }

    private static function upsertHarga(int $titikId, string $kode, float $hb, float $rf, string $sumber): void
    {
        Database::pdo()->prepare(
            "INSERT INTO harga_histori_ubikayu (titik_id, kode_periode, jenis_data, is_dummy, harga_beli, rafaksi_persen, sumber_data)
             VALUES (:id, :p, 'Harga tercatat (input WebGIS)', FALSE, :hb, :rf, :s)
             ON CONFLICT (titik_id, kode_periode) DO UPDATE SET
                jenis_data = EXCLUDED.jenis_data, is_dummy = FALSE,
                harga_beli = EXCLUDED.harga_beli, rafaksi_persen = EXCLUDED.rafaksi_persen,
                sumber_data = EXCLUDED.sumber_data, updated_at = now()"
        )->execute([':id' => $titikId, ':p' => $kode, ':hb' => $hb, ':rf' => $rf, ':s' => $sumber]);
    }
}
