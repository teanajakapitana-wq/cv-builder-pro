<?php
declare(strict_types=1);

/**
 * CV Builder Pro — LiteSpeed PHP 8.3 Zero-Cold-Start Persistence API
 * Exact parity with server.js (/api/health, GET/POST /api/cvs, DELETE /api/cvs/:id)
 * Developed by Muhammad Ma'mun, S.Sos
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate');

const CV_DATA_DIR = __DIR__ . '/data';
const CV_STORE_FILE = CV_DATA_DIR . '/cvs.json';
const CV_SEED_FILE = __DIR__ . '/seed.json';
const MAX_STORED_CVS = 50;

function cv_json(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function cv_atomic_write(string $path, array $data): void {
    if (!is_dir(CV_DATA_DIR)) {
        mkdir(CV_DATA_DIR, 0750, true);
    }
    $tmp = $path . '.' . getmypid() . '.' . bin2hex(random_bytes(4)) . '.tmp';
    file_put_contents($tmp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX);
    rename($tmp, $path);
}

function cv_read_store(): array {
    if (!is_dir(CV_DATA_DIR)) {
        mkdir(CV_DATA_DIR, 0750, true);
    }
    if (!file_exists(CV_STORE_FILE)) {
        $seedRaw = file_exists(CV_SEED_FILE) ? file_get_contents(CV_SEED_FILE) : '[]';
        $seed = json_decode((string)$seedRaw, true);
        $initial = is_array($seed) ? $seed : [];
        cv_atomic_write(CV_STORE_FILE, $initial);
        return $initial;
    }
    $raw = @file_get_contents(CV_STORE_FILE);
    $parsed = is_string($raw) ? json_decode($raw, true) : null;
    return is_array($parsed) ? array_values($parsed) : [];
}

$route = trim((string)($_GET['route'] ?? ''), '/');
if ($route === '') {
    $uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $route = trim((string)preg_replace('#^/api/?#', '', $uriPath), '/');
}
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

if ($route === 'health' && $method === 'GET') {
    cv_json(200, [
        'ok' => true,
        'service' => 'cv-builder-pro',
        'engine' => 'php-litespeed',
        'version' => '1.1.0',
        'credit' => "Developed by Muhammad Ma'mun, S.Sos"
    ]);
}

if ($route === 'cvs' && $method === 'GET') {
    cv_json(200, ['items' => cv_read_store()]);
}

if ($route === 'cvs' && $method === 'POST') {
    $rawBody = file_get_contents('php://input');
    if ($rawBody !== false && strlen($rawBody) > 2 * 1024 * 1024) {
        cv_json(413, ['error' => 'Payload exceeds maximum allowed size (2 MB)']);
    }
    $body = $rawBody ? json_decode($rawBody, true) : [];
    if (!is_array($body)) {
        cv_json(400, ['error' => 'Invalid JSON request body']);
    }
    $rawId = (isset($body['id']) && is_string($body['id']) && preg_match('/^[a-zA-Z0-9_-]{3,64}$/', $body['id']))
        ? $body['id']
        : 'cv_' . bin2hex(random_bytes(6));
    $cv = isset($body['cv']) && is_array($body['cv']) ? $body['cv'] : [];

    $items = cv_read_store();
    $record = [
        'id' => $rawId,
        'updatedAt' => gmdate('c'),
        'cv' => $cv
    ];
    $found = false;
    foreach ($items as $idx => $item) {
        if (($item['id'] ?? '') === $rawId) {
            $items[$idx] = $record;
            $found = true;
            break;
        }
    }
    if (!$found) {
        if (count($items) >= MAX_STORED_CVS) {
            cv_json(400, ['error' => 'Maksimum ' . MAX_STORED_CVS . ' versi CV tersimpan tercapai.']);
        }
        array_unshift($items, $record);
    }
    cv_atomic_write(CV_STORE_FILE, $items);
    cv_json(200, ['ok' => true, 'record' => $record]);
}

if (str_starts_with($route, 'cvs/') && $method === 'DELETE') {
    $targetId = substr($route, 4);
    if (!preg_match('/^[a-zA-Z0-9_-]{3,64}$/', $targetId)) {
        cv_json(400, ['error' => 'Invalid CV ID']);
    }
    $items = cv_read_store();
    $filtered = array_values(array_filter($items, fn($item) => ($item['id'] ?? '') !== $targetId));
    if (count($filtered) === count($items)) {
        cv_json(404, ['error' => 'CV version not found']);
    }
    cv_atomic_write(CV_STORE_FILE, $filtered);
    cv_json(200, ['ok' => true, 'deletedId' => $targetId]);
}

cv_json(404, ['error' => 'Resource not found']);
