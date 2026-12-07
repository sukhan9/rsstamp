<?php
/**
 * R.S Enterprises — Media Manager API (Images, Banners & Videos)
 * GET  api/media.php          List built-in images/* and uploaded uploads/media/*
 * POST api/media.php          Upload multipart 'file' OR JSON { action: "delete", name: "..." }
 */

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

$cfg = require __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

$pdo = rs_get_pdo($cfg);
$mediaDir = $cfg['media_dir'];
$mediaPrefix = rtrim($cfg['media_public_prefix'], '/');
rs_ensure_dir($mediaDir);

$IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
$VIDEO_EXTS = ['mp4', 'webm'];
$ALLOWED_EXTS = array_merge($IMAGE_EXTS, $VIDEO_EXTS);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    rs_require_auth($cfg);

    $items = [];
    // 1. Uploaded media in uploads/media/
    if (is_dir($mediaDir)) {
        foreach (scandir($mediaDir) as $fname) {
            if ($fname === '.' || $fname === '..' || $fname === '.htaccess' || $fname === 'index.html') continue;
            $full = $mediaDir . DIRECTORY_SEPARATOR . $fname;
            if (!is_file($full)) continue;
            $ext = strtolower(pathinfo($fname, PATHINFO_EXTENSION));
            if (!in_array($ext, $ALLOWED_EXTS, true)) continue;
            $items[] = [
                'name' => $fname,
                'url' => $mediaPrefix . '/' . $fname,
                'type' => in_array($ext, $VIDEO_EXTS, true) ? 'video' : 'image',
                'source' => 'uploaded',
                'size' => (int)filesize($full),
                'updatedAt' => gmdate('c', (int)filemtime($full)),
            ];
        }
    }

    // 2. Built-in images/
    $builtInDir = __DIR__ . '/../images';
    if (is_dir($builtInDir)) {
        foreach (scandir($builtInDir) as $fname) {
            if ($fname === '.' || $fname === '..') continue;
            if (strpos($fname, '-600.') !== false) continue; // skip thumbnail duplicates
            $full = $builtInDir . DIRECTORY_SEPARATOR . $fname;
            if (!is_file($full)) continue;
            $ext = strtolower(pathinfo($fname, PATHINFO_EXTENSION));
            if (!in_array($ext, $IMAGE_EXTS, true)) continue;
            $items[] = [
                'name' => $fname,
                'url' => 'images/' . $fname,
                'type' => 'image',
                'source' => 'builtin',
                'size' => (int)filesize($full),
                'updatedAt' => gmdate('c', (int)filemtime($full)),
            ];
        }
    }

    usort($items, function ($a, $b) {
        if ($a['source'] !== $b['source']) return $a['source'] === 'uploaded' ? -1 : 1;
        return strcmp($b['updatedAt'], $a['updatedAt']);
    });

    rs_respond(200, ['ok' => true, 'items' => $items]);
}

if ($method === 'POST') {
    // Multipart file upload
    if (!empty($_FILES['file'])) {
        $session = rs_require_auth($cfg, $_POST);
        $actor = (string)($session['actor'] ?? 'Owner');
        $f = $_FILES['file'];

        if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            rs_respond(400, ['ok' => false, 'error' => 'Upload failed (code ' . (int)($f['error'] ?? -1) . ')']);
        }
        if (($f['size'] ?? 0) <= 0 || ($f['size'] ?? 0) > 15 * 1024 * 1024) {
            rs_respond(400, ['ok' => false, 'error' => 'File must be between 1 byte and 15 MB']);
        }

        $origName = (string)($f['name'] ?? 'upload');
        $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
        if (!in_array($ext, $ALLOWED_EXTS, true)) {
            rs_respond(400, ['ok' => false, 'error' => 'Allowed formats: PNG, JPG, WEBP, GIF, MP4, WEBM']);
        }

        $tmpPath = $f['tmp_name'];
        $head = @file_get_contents($tmpPath, false, null, 0, 16);
        if ($ext === 'png' && substr((string)$head, 0, 8) !== "\x89PNG\r\n\x1a\n") {
            rs_respond(400, ['ok' => false, 'error' => 'Invalid PNG signature']);
        }
        if (($ext === 'jpg' || $ext === 'jpeg') && substr((string)$head, 0, 3) !== "\xFF\xD8\xFF") {
            rs_respond(400, ['ok' => false, 'error' => 'Invalid JPEG signature']);
        }
        if ($ext === 'gif' && substr((string)$head, 0, 3) !== 'GIF') {
            rs_respond(400, ['ok' => false, 'error' => 'Invalid GIF signature']);
        }
        if ($ext === 'webp' && (substr((string)$head, 0, 4) !== 'RIFF' || substr((string)$head, 8, 4) !== 'WEBP')) {
            rs_respond(400, ['ok' => false, 'error' => 'Invalid WEBP signature']);
        }

        $base = preg_replace('/[^a-zA-Z0-9_-]/', '-', pathinfo($origName, PATHINFO_FILENAME));
        $base = trim((string)$base, '-') ?: 'media';
        $safeName = substr($base, 0, 48) . '-' . substr(bin2hex(random_bytes(3)), 0, 6) . '.' . $ext;
        $target = $mediaDir . DIRECTORY_SEPARATOR . $safeName;

        if (!@move_uploaded_file($tmpPath, $target)) {
            rs_respond(500, ['ok' => false, 'error' => 'Failed to save file on Hostinger (check uploads/media/ permissions)']);
        }

        $url = $mediaPrefix . '/' . $safeName;
        rs_append_activity($cfg, $pdo, 'Media Uploaded', $safeName, $actor);

        rs_respond(200, [
            'ok' => true,
            'item' => [
                'name' => $safeName,
                'url' => $url,
                'type' => in_array($ext, $VIDEO_EXTS, true) ? 'video' : 'image',
                'source' => 'uploaded',
                'size' => (int)filesize($target),
                'updatedAt' => gmdate('c'),
            ],
        ]);
    }

    // JSON actions (delete)
    $raw = file_get_contents('php://input');
    $data = $raw ? json_decode($raw, true) : null;
    if (!is_array($data)) {
        rs_respond(400, ['ok' => false, 'error' => 'Invalid request']);
    }
    $session = rs_require_auth($cfg, $data);
    $actor = (string)($session['actor'] ?? 'Owner');

    if (($data['action'] ?? '') === 'delete') {
        $name = basename((string)($data['name'] ?? ''));
        if ($name === '' || $name === '.htaccess' || $name === 'index.html') {
            rs_respond(400, ['ok' => false, 'error' => 'Invalid file name']);
        }
        $target = $mediaDir . DIRECTORY_SEPARATOR . $name;
        if (!is_file($target)) {
            rs_respond(404, ['ok' => false, 'error' => 'File not found']);
        }
        if (!@unlink($target)) {
            rs_respond(500, ['ok' => false, 'error' => 'Could not delete file']);
        }
        rs_append_activity($cfg, $pdo, 'Media Deleted', $name, $actor);
        rs_respond(200, ['ok' => true]);
    }

    rs_respond(400, ['ok' => false, 'error' => 'Unknown media action']);
}

rs_respond(405, ['ok' => false, 'error' => 'Method not allowed']);
