<?php
/**
 * R.S Enterprises — Live Site Config API (Products, Categories, Homepage, Business Info)
 * GET  api/site-config.php    Public read of published website overrides
 * POST api/site-config.php    Authenticated admin save & publish
 */

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

$cfg = require __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

$pdo = rs_get_pdo($cfg);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $siteConfig = rs_get_setting($cfg, $pdo, 'site_config', $cfg['site_config_file'], []);
    if (!is_array($siteConfig)) $siteConfig = [];
    rs_respond(200, ['ok' => true, 'config' => $siteConfig]);
}

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $data = $raw ? json_decode($raw, true) : null;
    if (!is_array($data)) {
        rs_respond(400, ['ok' => false, 'error' => 'Invalid JSON payload']);
    }
    $session = rs_require_auth($cfg, $data);
    $actor = (string)($session['actor'] ?? 'Owner');

    $incoming = $data['config'] ?? null;
    if (!is_array($incoming)) {
        rs_respond(400, ['ok' => false, 'error' => 'Missing config object']);
    }

    $allowedKeys = ['business', 'categories', 'products', 'stampSizes', 'readyMadeStamps', 'reviews', 'faqs', 'homepage'];
    $clean = [];
    foreach ($allowedKeys as $k) {
        if (array_key_exists($k, $incoming)) {
            $clean[$k] = $incoming[$k];
        }
    }

    rs_set_setting($cfg, $pdo, 'site_config', $clean, $cfg['site_config_file']);
    rs_append_activity($cfg, $pdo, 'Website Config Published', 'Updated storefront configuration', $actor);
    rs_respond(200, ['ok' => true, 'storage' => $pdo ? 'mysql' : 'json']);
}

rs_respond(405, ['ok' => false, 'error' => 'Method not allowed']);
