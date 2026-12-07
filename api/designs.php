<?php
/**
 * R.S Enterprises — Shareable Customer Stamp Designs API (Hostinger MySQL + JSON fallback)
 * GET  api/designs.php?design=DES-...
 * POST api/designs.php  { action: "save_design", design: { ... } }
 */

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

$cfg = require __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';

$pdo = rs_get_pdo($cfg);
$file = $cfg['designs_file'];

if (!$pdo) {
    $dir = dirname($file);
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    if (!file_exists($file)) {
        @file_put_contents($file, json_encode(new stdClass(), JSON_PRETTY_PRINT));
    }
}

function readDesigns($file) {
    $raw = @file_get_contents($file);
    $decoded = $raw ? json_decode($raw, true) : [];
    return is_array($decoded) ? $decoded : [];
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $ref = preg_replace('/[^A-Za-z0-9_-]/', '', (string)($_GET['design'] ?? ''));
    if ($ref === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Missing design reference']);
        exit;
    }

    if ($pdo) {
        $stmt = $pdo->prepare('SELECT * FROM `customer_designs` WHERE `design_ref` = ?');
        $stmt->execute([$ref]);
        $row = $stmt->fetch();
        if (!$row) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Design not found']);
            exit;
        }
        $designState = json_decode((string)$row['design_state'], true);
        if (!is_array($designState)) $designState = [];
        $designState['designRef'] = $row['design_ref'];
        $designState['updatedAt'] = $row['updated_at'];
        echo json_encode(['ok' => true, 'design' => $designState]);
        exit;
    }

    $all = readDesigns($file);
    if (!isset($all[$ref])) {
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Design not found']);
        exit;
    }
    echo json_encode(['ok' => true, 'design' => $all[$ref]]);
    exit;
}

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    if (strlen((string)$raw) > 512 * 1024) {
        http_response_code(413);
        echo json_encode(['ok' => false, 'error' => 'Design payload too large']);
        exit;
    }
    $payload = json_decode((string)$raw, true);
    $design = $payload['design'] ?? null;
    if (!is_array($design)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Invalid design payload']);
        exit;
    }
    $ref = preg_replace('/[^A-Za-z0-9_-]/', '', (string)($design['designRef'] ?? ('DES-' . strtoupper(bin2hex(random_bytes(3))))));
    if ($ref === '') $ref = 'DES-' . strtoupper(bin2hex(random_bytes(3)));
    $now = gmdate('c');
    $design['designRef'] = $ref;
    $design['updatedAt'] = $now;

    if ($pdo) {
        $stmt = $pdo->prepare(
            'INSERT INTO `customer_designs` (`design_ref`, `size_id`, `ink_color`, `stamp_kind`, `design_state`, `updated_at`)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE `size_id` = VALUES(`size_id`), `ink_color` = VALUES(`ink_color`),
             `stamp_kind` = VALUES(`stamp_kind`), `design_state` = VALUES(`design_state`), `updated_at` = VALUES(`updated_at`)'
        );
        $stmt->execute([
            $ref,
            (string)($design['sizeId'] ?? 'Type-A'),
            (string)($design['inkColor'] ?? 'blue'),
            (string)($design['stampKind'] ?? 'pre-ink'),
            json_encode($design, JSON_UNESCAPED_UNICODE),
            $now,
        ]);
        echo json_encode(['ok' => true, 'designRef' => $ref]);
        exit;
    }

    $all = readDesigns($file);
    $all[$ref] = $design;
    if (count($all) > 400) {
        $all = array_slice($all, -400, null, true);
    }
    @file_put_contents($file, json_encode($all, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);

    echo json_encode(['ok' => true, 'designRef' => $ref]);
    exit;
}

http_response_code(405);
echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
