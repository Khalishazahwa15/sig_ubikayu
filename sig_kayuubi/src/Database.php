<?php
declare(strict_types=1);

/**
 * Koneksi PostgreSQL (Neon). Dibaca dari DATABASE_URL (atau POSTGRES_URL).
 * Untuk Vercel gunakan connection string *pooled* Neon (host mengandung "-pooler"), contoh:
 *   postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require
 */
final class Database
{
    private static ?PDO $pdo = null;

    public static function url(): ?string
    {
        return Env::get('DATABASE_URL') ?? Env::get('POSTGRES_URL') ?? Env::get('DATABASE_URL_UNPOOLED');
    }

    public static function name(): string
    {
        $url = self::url();
        $parts = $url ? parse_url($url) : false;
        return $parts ? ltrim((string) ($parts['path'] ?? ''), '/') : '';
    }

    public static function pdo(): PDO
    {
        if (self::$pdo !== null) {
            return self::$pdo;
        }

        $url = self::url();
        if (!$url) {
            throw new RuntimeException('DATABASE_URL belum diatur. Isi di file .env (lokal) atau Environment Variables Vercel.');
        }
        $p = parse_url($url);
        if (!$p || empty($p['host']) || empty($p['path'])) {
            throw new RuntimeException('Format DATABASE_URL tidak valid.');
        }
        parse_str($p['query'] ?? '', $query);

        $host    = $p['host'];
        $isLocal = in_array($host, ['localhost', '127.0.0.1', '::1'], true);
        $isNeon  = str_ends_with($host, '.neon.tech');
        $sslmode = $query['sslmode'] ?? ($isLocal ? 'prefer' : 'require');

        if ($isNeon && !str_contains($host, '-pooler')) {
            error_log('[DB] Memakai koneksi Neon non-pooled. Di Vercel (serverless) disarankan connection string pooled (host berisi "-pooler").');
        }

        $dsn = sprintf(
            'pgsql:host=%s;port=%d;dbname=%s;sslmode=%s;connect_timeout=15',
            $host,
            (int) ($p['port'] ?? 5432),
            ltrim($p['path'], '/'),
            $sslmode
        );
        $user = isset($p['user']) ? urldecode($p['user']) : null;
        $pass = isset($p['pass']) ? urldecode($p['pass']) : null;
        $opts = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            // Wajib: pooler (PgBouncer, mode transaksi) tidak andal untuk prepared statement server-side.
            PDO::ATTR_EMULATE_PREPARES   => true,
        ];

        try {
            self::$pdo = new PDO($dsn, $user, $pass, $opts);
        } catch (PDOException $e) {
            // libpq lama tanpa SNI -> Neon membalas "Endpoint ID is not specified".
            // Solusi resmi Neon: kirim endpoint ID lewat parameter options.
            if ($isNeon && stripos($e->getMessage(), 'endpoint') !== false) {
                $endpoint = preg_replace('/-pooler$/', '', explode('.', $host)[0]);
                self::$pdo = new PDO($dsn . ";options='endpoint=" . $endpoint . "'", $user, $pass, $opts);
            } else {
                throw $e;
            }
        }
        return self::$pdo;
    }
}
