<?php
declare(strict_types=1);

/** GET /api/status - cek koneksi database. */
final class StatusHandler
{
    public static function handle(string $method, ?int $id): void
    {
        try {
            $pdo = Database::pdo();
            $postgis = (bool) $pdo->query("SELECT COUNT(*) FROM pg_extension WHERE extname = 'postgis'")->fetchColumn();
            Http::json([
                'storage_mode'  => 'postgres',
                'database_name' => Database::name() ?: 'neon',
                'postgis_active' => $postgis,
                'message'       => 'PostgreSQL' . ($postgis ? ' + PostGIS' : '') . ' (Neon)',
            ]);
        } catch (Throwable $e) {
            Http::json([
                'storage_mode'  => 'offline',
                'database_name' => '-',
                'postgis_active' => false,
                'message'       => 'Database tidak terhubung',
                'error'         => Env::bool('APP_DEBUG') ? $e->getMessage() : null,
            ], 503);
        }
    }
}
