<?php
/**
 * Pintu masuk tunggal REST API WebGIS Ubi Kayu Lampung.
 *
 *   GET    /api/status
 *   GET    /api/periode                 POST /api/periode
 *   GET    /api/direktori
 *   GET    /api/kabupaten
 *   GET    /api/titik-sentra            POST /api/titik-sentra
 *   PUT    /api/titik-sentra/{id}       DELETE /api/titik-sentra/{id}
 *   GET    /api/perpindahan-pemasok
 *   GET    /api/statistik-produksi      POST / PUT /{id} / DELETE /{id}
 */

declare(strict_types=1);

require_once __DIR__ . '/../src/bootstrap.php';

Http::cors();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Endpoint & id: dari query (diisi vercel.json) atau dari path /api/{endpoint}/{id}.
$endpoint = strtolower(trim((string) ($_GET['endpoint'] ?? ''), '/'));
$id = isset($_GET['id']) && $_GET['id'] !== '' ? (int) $_GET['id'] : null;
if ($endpoint === '') {
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '';
    if (preg_match('#/api/([a-z\-]+)(?:/(\d+))?/?$#i', $path, $m)) {
        $endpoint = strtolower($m[1]);
        $id = isset($m[2]) ? (int) $m[2] : $id;
    }
}

$routes = [
    'status'              => StatusHandler::class,
    'periode'             => PeriodeHandler::class,
    'direktori'           => DirektoriHandler::class,
    'kabupaten'           => KabupatenHandler::class,
    'titik-sentra'        => TitikSentraHandler::class,
    'perpindahan-pemasok' => PerpindahanHandler::class,
    'statistik-produksi'  => StatistikProduksiHandler::class,
];

if (!isset($routes[$endpoint])) {
    Http::error('Endpoint tidak ditemukan: ' . $endpoint, 404);
}

try {
    Http::guardWrite($method);
    $routes[$endpoint]::handle($method, $id);
} catch (Throwable $e) {
    error_log('[API ' . $endpoint . '] ' . $e->getMessage());
    // PDOException adalah turunan RuntimeException, jadi harus dibedakan dulu:
    // hanya error koneksi sungguhan (SQLSTATE 08xxx / pesan "connect") atau DATABASE_URL bermasalah.
    if ($e instanceof PDOException) {
        $isConnection = str_starts_with((string) $e->getCode(), '08')
            || stripos($e->getMessage(), 'could not connect') !== false
            || stripos($e->getMessage(), 'connection to server') !== false
            || stripos($e->getMessage(), 'could not find driver') !== false
            || stripos($e->getMessage(), 'password authentication') !== false;
    } else {
        $isConnection = $e instanceof RuntimeException;
    }
    Http::json([
        'error' => $isConnection
            ? 'Tidak dapat terhubung ke database. Periksa DATABASE_URL.'
            : 'Terjadi kesalahan pada server (kemungkinan struktur tabel belum sesuai: jalankan database/reset.sql lalu schema.sql dan seed.sql).',
        'detail' => Env::bool('APP_DEBUG') ? $e->getMessage() : null,
    ], $isConnection ? 503 : 500);
}
