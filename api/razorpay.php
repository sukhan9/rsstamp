<?php
/**
 * R.S Enterprises — Razorpay Payment Gateway API (Hostinger PHP + MySQL)
 * GET  api/razorpay.php         Public status & Key ID (never exposes Key Secret)
 * POST api/razorpay.php         create_razorpay_order | verify_payment
 */

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

$cfg = require __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

$pdo = rs_get_pdo($cfg);

function getRazorpayConfig($cfg, $pdo) {
    $saved = rs_get_setting($cfg, $pdo, 'razorpay_settings', $cfg['razorpay_settings_file'], []);
    if (!is_array($saved)) $saved = [];
    $base = $cfg['razorpay'] ?? [];
    return [
        'enabled'    => array_key_exists('enabled', $saved) ? (bool)$saved['enabled'] : !empty($base['enabled']),
        'key_id'     => trim((string)($saved['key_id'] ?? $base['key_id'] ?? '')),
        'key_secret' => trim((string)($saved['key_secret'] ?? $base['key_secret'] ?? '')),
    ];
}

function lookupOrderAmountInr($cfg, $pdo, $orderId, $fallbackRupees = 0) {
    if ($pdo) {
        $stmt = $pdo->prepare('SELECT `server_verified_total`, `total_price` FROM `orders` WHERE `id` = ? LIMIT 1');
        $stmt->execute([$orderId]);
        $row = $stmt->fetch();
        if ($row) {
            if ($row['server_verified_total'] !== null && (float)$row['server_verified_total'] > 0) {
                return (float)$row['server_verified_total'];
            }
            if (preg_match('/(\d+(?:\.\d+)?)/', str_replace(',', '', (string)$row['total_price']), $m)) {
                return (float)$m[1];
            }
        }
    } else {
        $orders = rs_read_json($cfg['orders_file'], []);
        foreach ($orders as $o) {
            if (($o['id'] ?? '') === $orderId) {
                if (isset($o['serverVerifiedTotal']) && is_numeric($o['serverVerifiedTotal']) && $o['serverVerifiedTotal'] > 0) {
                    return (float)$o['serverVerifiedTotal'];
                }
                if (preg_match('/(\d+(?:\.\d+)?)/', str_replace(',', '', (string)($o['totalPrice'] ?? '')), $m)) {
                    return (float)$m[1];
                }
            }
        }
    }
    return max(0, (float)$fallbackRupees);
}

function markOrderPaidInStorage($cfg, $pdo, $orderId, $rzpOrderId, $rzpPaymentId) {
    $now = gmdate('c');
    $noteAppend = "Paid via Razorpay (Payment ID: {$rzpPaymentId}, Order ID: {$rzpOrderId})";

    if ($pdo) {
        $stmt = $pdo->prepare('SELECT `status`, `internal_notes`, `history` FROM `orders` WHERE `id` = ? LIMIT 1');
        $stmt->execute([$orderId]);
        $row = $stmt->fetch();
        if (!$row) return false;
        $history = json_decode((string)($row['history'] ?? '[]'), true);
        if (!is_array($history)) $history = [];
        array_unshift($history, ['at' => $now, 'status' => 'Paid in Full', 'note' => $noteAppend]);
        $newStatus = ($row['status'] === 'New Enquiry' || $row['status'] === 'Awaiting Confirmation')
            ? 'Approved for Production'
            : $row['status'];
        $notes = trim((string)$row['internal_notes']);
        $notes = $notes !== '' ? ($notes . "\n" . $noteAppend) : $noteAppend;

        $up = $pdo->prepare('UPDATE `orders` SET `payment_status` = ?, `status` = ?, `internal_notes` = ?, `history` = ?, `updated_at` = ? WHERE `id` = ?');
        return $up->execute(['Paid in Full', $newStatus, $notes, json_encode(array_slice($history, 0, 20), JSON_UNESCAPED_UNICODE), $now, $orderId]);
    }

    $orders = rs_read_json($cfg['orders_file'], []);
    $updated = false;
    foreach ($orders as &$item) {
        if (($item['id'] ?? '') === $orderId) {
            $item['paymentStatus'] = 'Paid in Full';
            if (($item['status'] ?? '') === 'New Enquiry' || ($item['status'] ?? '') === 'Awaiting Confirmation') {
                $item['status'] = 'Approved for Production';
            }
            $prevNotes = trim((string)($item['internalNotes'] ?? ''));
            $item['internalNotes'] = $prevNotes !== '' ? ($prevNotes . "\n" . $noteAppend) : $noteAppend;
            $hist = is_array($item['history'] ?? null) ? $item['history'] : [];
            array_unshift($hist, ['at' => $now, 'status' => 'Paid in Full', 'note' => $noteAppend]);
            $item['history'] = array_slice($hist, 0, 20);
            $item['updatedAt'] = $now;
            $updated = true;
        }
    }
    unset($item);
    if ($updated) rs_write_json($cfg['orders_file'], $orders);
    return $updated;
}

$rzp = getRazorpayConfig($cfg, $pdo);
$isConfigured = !empty($rzp['enabled']) && $rzp['key_id'] !== '' && $rzp['key_secret'] !== '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    rs_respond(200, [
        'ok' => true,
        'enabled' => $isConfigured,
        'keyId' => $isConfigured ? $rzp['key_id'] : '',
    ]);
}

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $data = $raw ? json_decode($raw, true) : null;
    if (!is_array($data)) {
        rs_respond(400, ['ok' => false, 'error' => 'Invalid JSON payload']);
    }
    if (!$isConfigured) {
        rs_respond(503, ['ok' => false, 'error' => 'Razorpay is not enabled or configured in Admin Settings yet.']);
    }

    $action = (string)($data['action'] ?? '');

    if ($action === 'create_razorpay_order') {
        $orderId = preg_replace('/[^A-Za-z0-9_-]/', '', (string)($data['orderId'] ?? ''));
        if ($orderId === '') {
            rs_respond(400, ['ok' => false, 'error' => 'Missing orderId']);
        }
        $amountInr = lookupOrderAmountInr($cfg, $pdo, $orderId, (float)($data['amountInr'] ?? 0));
        if ($amountInr < 1) {
            rs_respond(400, ['ok' => false, 'error' => 'Order does not have a fixed payable amount. Use WhatsApp order confirmation instead.']);
        }
        $amountPaise = (int)round($amountInr * 100);

        if (!function_exists('curl_init')) {
            rs_respond(500, ['ok' => false, 'error' => 'PHP cURL extension is required for Razorpay Orders API.']);
        }

        $ch = curl_init('https://api.razorpay.com/v1/orders');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_USERPWD => $rzp['key_id'] . ':' . $rzp['key_secret'],
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_TIMEOUT => 20,
            CURLOPT_POSTFIELDS => json_encode([
                'amount' => $amountPaise,
                'currency' => 'INR',
                'receipt' => substr($orderId, 0, 40),
                'notes' => [
                    'rs_order_id' => $orderId,
                    'site' => 'rsstamp.com',
                ],
            ]),
        ]);
        $respBody = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr = curl_error($ch);
        curl_close($ch);

        if ($respBody === false || $httpCode < 200 || $httpCode >= 300) {
            $errParsed = $respBody ? json_decode($respBody, true) : null;
            $msg = $errParsed['error']['description'] ?? ($curlErr ?: 'Razorpay order creation failed');
            rs_respond(502, ['ok' => false, 'error' => $msg]);
        }

        $rzpOrder = json_decode($respBody, true);
        if (empty($rzpOrder['id'])) {
            rs_respond(502, ['ok' => false, 'error' => 'Invalid Razorpay response']);
        }

        rs_respond(200, [
            'ok' => true,
            'keyId' => $rzp['key_id'],
            'razorpayOrderId' => $rzpOrder['id'],
            'amountPaise' => $amountPaise,
            'currency' => 'INR',
        ]);
    }

    if ($action === 'verify_payment') {
        $orderId = preg_replace('/[^A-Za-z0-9_-]/', '', (string)($data['orderId'] ?? ''));
        $rzpOrderId = trim((string)($data['razorpay_order_id'] ?? ''));
        $rzpPaymentId = trim((string)($data['razorpay_payment_id'] ?? ''));
        $rzpSignature = trim((string)($data['razorpay_signature'] ?? ''));

        if ($orderId === '' || $rzpOrderId === '' || $rzpPaymentId === '' || $rzpSignature === '') {
            rs_respond(400, ['ok' => false, 'error' => 'Missing Razorpay verification fields']);
        }

        $expected = hash_hmac('sha256', $rzpOrderId . '|' . $rzpPaymentId, $rzp['key_secret']);
        if (!hash_equals($expected, $rzpSignature)) {
            rs_append_activity($cfg, $pdo, 'Payment Failed', "Invalid Razorpay signature for {$orderId}", 'System');
            rs_respond(400, ['ok' => false, 'error' => 'Payment signature verification failed']);
        }

        markOrderPaidInStorage($cfg, $pdo, $orderId, $rzpOrderId, $rzpPaymentId);
        rs_append_activity($cfg, $pdo, 'Payment Verified', "{$orderId} paid via Razorpay ({$rzpPaymentId})", 'Customer');

        rs_respond(200, [
            'ok' => true,
            'orderId' => $orderId,
            'paymentId' => $rzpPaymentId,
            'paymentStatus' => 'Paid in Full',
        ]);
    }

    rs_respond(400, ['ok' => false, 'error' => 'Unknown Razorpay action']);
}

rs_respond(405, ['ok' => false, 'error' => 'Method not allowed']);
