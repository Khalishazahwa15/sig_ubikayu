<?php
/**
 * Router untuk server bawaan PHP (khusus pengembangan lokal).
 *
 *   php -S localhost:8000 -t public router.php
 *
 * - /api/...  -> api/index.php
 * - lainnya   -> berkas statis di folder public/
 */
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if (str_starts_with($path, '/api/')) {
    require __DIR__ . '/api/index.php';
    return true;
}
return false; // biarkan server PHP melayani berkas statis dari public/
