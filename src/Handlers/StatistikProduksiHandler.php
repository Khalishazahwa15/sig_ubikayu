<?php
declare(strict_types=1);

/** CRUD /api/statistik-produksi[/{id}] - data produksi tambahan per kabupaten & tahun. */
final class StatistikProduksiHandler
{
    private const COLS = 'id, kabupaten, tahun, luas_panen_ha, produksi_ton, produktivitas_ton_ha';

    public static function handle(string $method, ?int $id): void
    {
        $pdo = Database::pdo();

        if ($method === 'GET') {
            $rows = $pdo->query('SELECT ' . self::COLS . ' FROM statistik_produksi ORDER BY tahun, kabupaten')->fetchAll();
            Http::json(['storage_mode' => 'postgres', 'data' => array_map([self::class, 'format'], $rows)]);
        }

        if ($method === 'DELETE') {
            $stmt = $pdo->prepare('DELETE FROM statistik_produksi WHERE id = :id');
            $stmt->execute([':id' => (int) $id]);
            if ($stmt->rowCount() < 1) {
                Http::error('Data tidak ditemukan.', 404);
            }
            Http::json(['message' => 'Data berhasil dihapus.']);
        }

        if ($method === 'POST' || $method === 'PUT') {
            $in = Http::input();
            $kab  = trim((string) ($in['kabupaten'] ?? ''));
            $year = (int) ($in['tahun'] ?? 0);
            $area = (float) ($in['luas_panen_ha'] ?? 0);
            $prod = (float) ($in['produksi_ton'] ?? -1);
            if ($kab === '' || $year < 1900 || $year > 2200 || $area <= 0 || $prod < 0) {
                Http::error('Kabupaten, tahun, luas panen (>0), dan produksi (>=0) wajib diisi.', 422);
            }
            $params = [':kab' => $kab, ':thn' => $year, ':luas' => $area, ':prod' => $prod];

            try {
                if ($method === 'POST') {
                    $stmt = $pdo->prepare(
                        'INSERT INTO statistik_produksi (kabupaten, tahun, luas_panen_ha, produksi_ton)
                         VALUES (:kab, :thn, :luas, :prod) RETURNING ' . self::COLS
                    );
                    $stmt->execute($params);
                    $status = 201;
                } else {
                    $stmt = $pdo->prepare(
                        'UPDATE statistik_produksi
                         SET kabupaten = :kab, tahun = :thn, luas_panen_ha = :luas, produksi_ton = :prod, updated_at = now()
                         WHERE id = :id RETURNING ' . self::COLS
                    );
                    $stmt->execute($params + [':id' => (int) ($id ?? $in['id'] ?? 0)]);
                    $status = 200;
                }
            } catch (PDOException $e) {
                if ($e->getCode() === '23505') { // unique_violation
                    Http::error('Data untuk kabupaten dan tahun tersebut sudah ada. Gunakan Edit untuk memperbarui.', 409);
                }
                throw $e;
            }
            $row = $stmt->fetch();
            if (!$row) {
                Http::error('Data yang akan diperbarui tidak ditemukan.', 404);
            }
            Http::json(['message' => 'Data statistik berhasil disimpan.', 'data' => self::format($row)], $status);
        }

        Http::error('Metode tidak didukung.', 405);
    }

    private static function format(array $r): array
    {
        return [
            'id' => (int) $r['id'],
            'kabupaten' => $r['kabupaten'],
            'tahun' => (string) $r['tahun'],
            'luas_panen_ha' => (float) $r['luas_panen_ha'],
            'produksi_ton' => (float) $r['produksi_ton'],
            'produktivitas_ton_ha' => (float) $r['produktivitas_ton_ha'],
        ];
    }
}
