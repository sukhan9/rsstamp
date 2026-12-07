<?php
/**
 * R.S Enterprises — Shared API Helpers (Auth, Settings, Activity, JSON Storage)
 */

function rs_respond($status, $payload) {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function rs_clean_header($val) {
    return str_replace(["\r", "\n"], '', trim((string)$val));
}

function rs_ensure_dir($dir) {
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
}

function rs_read_json($file, $default = []) {
    if (!file_exists($file)) return $default;
    $raw = @file_get_contents($file);
    $d = $raw ? json_decode($raw, true) : null;
    return is_array($d) ? $d : $default;
}

function rs_write_json($file, $data, $preserveKeys = false) {
    rs_ensure_dir(dirname($file));
    $out = $preserveKeys ? $data : (is_array($data) ? array_values($data) : $data);
    return @file_put_contents($file, json_encode($out, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX) !== false;
}

function rs_get_setting($cfg, $pdo, $key, $fallbackFile = null, $default = null) {
    if ($pdo) {
        $stmt = $pdo->prepare('SELECT `setting_value` FROM `admin_settings` WHERE `setting_key` = ?');
        $stmt->execute([$key]);
        $val = $stmt->fetchColumn();
        if (is_string($val) && $val !== '') {
            $decoded = json_decode($val, true);
            return json_last_error() === JSON_ERROR_NONE ? $decoded : $val;
        }
    }
    if ($fallbackFile && file_exists($fallbackFile)) {
        return rs_read_json($fallbackFile, $default);
    }
    return $default;
}

function rs_set_setting($cfg, $pdo, $key, $value, $fallbackFile = null) {
    $now = gmdate('c');
    $encoded = is_string($value) ? $value : json_encode($value, JSON_UNESCAPED_UNICODE);
    $ok = false;
    if ($pdo) {
        $stmt = $pdo->prepare(
            'INSERT INTO `admin_settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`), `updated_at` = VALUES(`updated_at`)'
        );
        $ok = $stmt->execute([$key, $encoded, $now]);
    }
    if ($fallbackFile) {
        $ok = rs_write_json($fallbackFile, is_array($value) ? $value : ['value' => $value], true) || $ok;
    }
    return $ok;
}

function rs_append_activity($cfg, $pdo, $action, $detail, $actor = 'System') {
    $at = gmdate('c');
    if ($pdo) {
        $stmt = $pdo->prepare('INSERT INTO `activity_logs` (`at`, `action`, `detail`, `actor`) VALUES (?, ?, ?, ?)');
        $stmt->execute([$at, $action, $detail, $actor]);
        return;
    }
    $logs = rs_read_json($cfg['activity_file'], []);
    array_unshift($logs, [
        'at' => $at,
        'action' => $action,
        'detail' => $detail,
        'actor' => $actor,
    ]);
    rs_write_json($cfg['activity_file'], array_slice($logs, 0, 250));
}

function rs_sign_token($cfg, $payload) {
    $data = rtrim(strtr(base64_encode(json_encode($payload)), '+/', '-_'), '=');
    $sig = rtrim(strtr(base64_encode(hash_hmac('sha256', $data, $cfg['hmac_secret'], true)), '+/', '-_'), '=');
    return $data . '.' . $sig;
}

function rs_verify_token($cfg, $token) {
    if (!$token || !is_string($token)) return null;
    $parts = explode('.', $token);
    if (count($parts) !== 2) return null;
    [$data, $sig] = $parts;
    $expected = rtrim(strtr(base64_encode(hash_hmac('sha256', $data, $cfg['hmac_secret'], true)), '+/', '-_'), '=');
    if (!hash_equals($expected, $sig)) return null;
    $json = base64_decode(strtr($data, '-_', '+/'));
    $parsed = json_decode((string)$json, true);
    if (!is_array($parsed) || empty($parsed['exp']) || time() > (int)$parsed['exp']) return null;
    return $parsed;
}

function rs_get_request_token($data = []) {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (stripos($authHeader, 'Bearer ') === 0) {
        return trim(substr($authHeader, 7));
    }
    return trim((string)($data['token'] ?? $_POST['token'] ?? $_GET['token'] ?? ''));
}

function rs_require_auth($cfg, $data = []) {
    $token = rs_get_request_token($data);
    $session = rs_verify_token($cfg, $token);
    if (!$session) {
        rs_respond(401, ['ok' => false, 'error' => 'Unauthorized']);
    }
    return $session;
}
