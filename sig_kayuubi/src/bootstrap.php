<?php
/**
 * Bootstrap: memuat semua kelas inti dan membaca berkas .env (hanya untuk lokal).
 * Di Vercel, variabel diisi lewat Project Settings > Environment Variables.
 */

declare(strict_types=1);

define('APP_ROOT', dirname(__DIR__));

require_once __DIR__ . '/Env.php';
require_once __DIR__ . '/Http.php';
require_once __DIR__ . '/Database.php';
require_once __DIR__ . '/Pricing.php';
require_once __DIR__ . '/Geo.php';

foreach (glob(__DIR__ . '/Handlers/*.php') as $handlerFile) {
    require_once $handlerFile;
}

Env::loadFile(APP_ROOT . '/.env');
