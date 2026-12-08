<?php
declare(strict_types=1);

/** Helper respons & input HTTP untuk API JSON. */
final class Http
{
    public static function json(mixed $data, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
        exit;
    }

    public static function error(string $message, int $status = 400): never
    {
        self::json(['error' => $message], $status);
    }

    /** Body JSON (atau form) sebagai array. */
    public static function input(): array
    {
        $raw = file_get_contents('php://input');
        $decoded = $raw ? json_decode($raw, true) : null;
        return is_array($decoded) ? $decoded : $_POST;
    }

    public static function cors(): void
    {
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    }

    /** Tolak penulisan jika READ_ONLY=1 (berguna untuk demo publik). */
    public static function guardWrite(string $method): void
    {
        if ($method !== 'GET' && Env::bool('READ_ONLY')) {
            self::error('Aplikasi dalam mode baca-saja (READ_ONLY). Perubahan data dinonaktifkan.', 403);
        }
    }
}
