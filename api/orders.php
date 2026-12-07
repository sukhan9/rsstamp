<?php
/**
 * R.S Enterprises — Hostinger Order, B2B, Staff, Notifications & Admin API
 * Supports Hostinger MySQL (PDO) with automatic protected JSON fallback.
 */

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

$cfg = require __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

$pdo = rs_get_pdo($cfg);

$CANONICAL_PRICES = [
    'Type-A' => 430,
    'Type-B' => 385,
    'Type-C' => 290,
    'Type-D' => 325,
    'Type-E' => 290,
    'Pocket' => 430,
    'Pocket Stamp' => 430,
    'Type-Q' => 450,
    'Type-R' => 385,
    'Type-S' => 615,
    'Type-T' => 950,
    'Type-X' => 540,
    'Type-Y' => 500,
    'Type-J' => 275,
    'Type-K' => 240,
    'Type-P' => null,
];

$VALID_STATUSES = [
    'New Enquiry',
    'Artwork Reviewing',
    'Awaiting Customer Approval',
    'Approved for Production',
    'In Production',
    'Ready for Pickup',
    'Completed',
    'Cancelled',
];

$VALID_LEAD_STATUSES = [
    'New Lead',
    'Quoted',
    'Negotiation',
    'Sample Dispatched',
    'Converted',
    'Closed',
];

$VALID_STAFF_ROLES = ['Manager', 'Production', 'Viewer'];

function ensureStorage($cfg, $pdo) {
    rs_ensure_dir($cfg['uploads_dir']);
    rs_ensure_dir($cfg['media_dir']);
    if ($pdo) return;
    $dataDir = dirname($cfg['orders_file']);
    rs_ensure_dir($dataDir);
    foreach ([$cfg['orders_file'], $cfg['b2b_file'], $cfg['activity_file'], $cfg['staff_file']] as $f) {
        if (!file_exists($f)) @file_put_contents($f, json_encode([], JSON_PRETTY_PRINT));
    }
}

function checkRateLimit($cfg, $pdo, $maxRequests = 35, $windowSec = 900) {
    $ip = substr((string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 0, 64);
    $now = time();

    if ($pdo) {
        $stmt = $pdo->prepare('SELECT `timestamps_json` FROM `rate_limits` WHERE `ip` = ?');
        $stmt->execute([$ip]);
        $row = $stmt->fetch();
        $list = $row ? json_decode((string)$row['timestamps_json'], true) : [];
        if (!is_array($list)) $list = [];
        $timestamps = array_values(array_filter($list, function ($ts) use ($now, $windowSec) {
            return ($now - (int)$ts) < $windowSec;
        }));
        if (count($timestamps) >= $maxRequests) return false;
        $timestamps[] = $now;
        $up = $pdo->prepare('INSERT INTO `rate_limits` (`ip`, `timestamps_json`, `updated_at`) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE `timestamps_json` = VALUES(`timestamps_json`), `updated_at` = VALUES(`updated_at`)');
        $up->execute([$ip, json_encode($timestamps), $now]);
        return true;
    }

    $buckets = rs_read_json($cfg['ratelimit_file'], []);
    $timestamps = array_values(array_filter($buckets[$ip] ?? [], function ($ts) use ($now, $windowSec) {
        return ($now - (int)$ts) < $windowSec;
    }));
    if (count($timestamps) >= $maxRequests) return false;
    $timestamps[] = $now;
    $buckets[$ip] = $timestamps;
    rs_write_json($cfg['ratelimit_file'], $buckets, true);
    return true;
}

function verifyOwnerPassword($cfg, $pdo, $input) {
    $pw = trim((string)$input);
    if ($pw === '') return false;

    if (!empty($cfg['admin_password_hash'])) {
        return password_verify($pw, $cfg['admin_password_hash']);
    }
    if ($pdo) {
        $stmt = $pdo->prepare('SELECT `setting_value` FROM `admin_settings` WHERE `setting_key` = ?');
        $stmt->execute(['admin_password_hash']);
        $hash = $stmt->fetchColumn();
        if (is_string($hash) && $hash !== '') {
            return password_verify($pw, $hash);
        }
    }
    if (file_exists($cfg['auth_file'])) {
        $auth = rs_read_json($cfg['auth_file'], []);
        if (!empty($auth['password_hash'])) {
            return password_verify($pw, $auth['password_hash']);
        }
    }
    return hash_equals($cfg['initial_setup_sha256'], hash('sha256', $pw));
}

function verifyStaffLogin($cfg, $pdo, $username, $password) {
    $uname = strtolower(trim((string)$username));
    $pw = trim((string)$password);
    if ($uname === '' || $pw === '') return null;

    if ($pdo) {
        $stmt = $pdo->prepare('SELECT * FROM `staff_users` WHERE LOWER(`username`) = ? AND `active` = 1 LIMIT 1');
        $stmt->execute([$uname]);
        $row = $stmt->fetch();
        if ($row && password_verify($pw, (string)$row['password_hash'])) {
            return [
                'id' => (int)$row['id'],
                'username' => $row['username'],
                'fullName' => $row['full_name'],
                'role' => $row['role'],
            ];
        }
        return null;
    }

    $list = rs_read_json($cfg['staff_file'], []);
    foreach ($list as $st) {
        if (strtolower((string)($st['username'] ?? '')) === $uname && !empty($st['active'])) {
            if (password_verify($pw, (string)($st['password_hash'] ?? ''))) {
                return [
                    'id' => $st['id'] ?? $uname,
                    'username' => $st['username'],
                    'fullName' => $st['fullName'] ?? $st['username'],
                    'role' => $st['role'] ?? 'Manager',
                ];
            }
        }
    }
    return null;
}

function listStaffSafe($cfg, $pdo) {
    if ($pdo) {
        $rows = $pdo->query('SELECT `id`, `username`, `full_name`, `role`, `active`, `created_at`, `updated_at` FROM `staff_users` ORDER BY `id` ASC')->fetchAll();
        return array_map(function ($r) {
            return [
                'id' => (int)$r['id'],
                'username' => $r['username'],
                'fullName' => $r['full_name'],
                'role' => $r['role'],
                'active' => (bool)$r['active'],
                'createdAt' => $r['created_at'],
            ];
        }, $rows);
    }
    $list = rs_read_json($cfg['staff_file'], []);
    return array_map(function ($s) {
        return [
            'id' => $s['id'] ?? '',
            'username' => $s['username'] ?? '',
            'fullName' => $s['fullName'] ?? '',
            'role' => $s['role'] ?? 'Manager',
            'active' => !empty($s['active']),
            'createdAt' => $s['createdAt'] ?? '',
        ];
    }, $list);
}

function mapMysqlOrderRow($r) {
    $textLines = json_decode((string)($r['text_lines'] ?? '[]'), true);
    $history = json_decode((string)($r['history'] ?? '[]'), true);
    return [
        'id' => $r['id'],
        'createdAt' => $r['created_at'],
        'updatedAt' => $r['updated_at'],
        'status' => $r['status'],
        'approvalStatus' => $r['approval_status'],
        'paymentStatus' => $r['payment_status'],
        'type' => $r['type'],
        'name' => $r['name'],
        'phone' => $r['phone'],
        'email' => $r['email'],
        'company' => $r['company'],
        'delivery' => $r['delivery'],
        'stampSize' => $r['stamp_size'],
        'dimensions' => $r['dimensions'],
        'inkColor' => $r['ink_color'],
        'stampKind' => $r['stamp_kind'],
        'quantity' => (int)$r['quantity'],
        'unitPrice' => $r['unit_price'],
        'totalPrice' => $r['total_price'],
        'serverVerifiedTotal' => $r['server_verified_total'] !== null ? (float)$r['server_verified_total'] : null,
        'textLines' => is_array($textLines) ? $textLines : [],
        'summary' => $r['summary'],
        'details' => $r['details'],
        'designRef' => $r['design_ref'],
        'imageUrl' => $r['image_url'],
        'internalNotes' => $r['internal_notes'],
        'history' => is_array($history) ? $history : [],
        'emailSent' => (bool)$r['email_sent'],
        'emailNote' => $r['email_note'],
    ];
}

function mapMysqlB2BRow($r) {
    $items = json_decode((string)($r['items_json'] ?? '[]'), true);
    return [
        'id' => $r['id'],
        'createdAt' => $r['created_at'],
        'updatedAt' => $r['updated_at'],
        'mode' => $r['mode'],
        'company' => $r['company'],
        'contactName' => $r['contact_name'],
        'phone' => $r['phone'],
        'email' => $r['email'],
        'gst' => $r['gst_no'],
        'requiredDate' => $r['required_date'],
        'leadStatus' => $r['lead_status'],
        'followUpDate' => $r['follow_up_date'],
        'items' => is_array($items) ? $items : [],
        'notes' => $r['notes'],
        'sampleFile' => $r['sample_file'],
        'summary' => $r['summary'],
    ];
}

function getEffectiveEmailSettings($cfg, $pdo) {
    $saved = rs_get_setting($cfg, $pdo, 'email_settings', $cfg['email_settings_file'], []);
    if (!is_array($saved)) $saved = [];
    return [
        'recipient_email' => (string)($saved['recipient_email'] ?? $cfg['recipient_email']),
        'from_email'      => (string)($saved['from_email'] ?? $cfg['from_email']),
        'from_name'       => (string)($saved['from_name'] ?? $cfg['from_name']),
        'enabled'         => array_key_exists('enabled', $saved) ? (bool)$saved['enabled'] : true,
    ];
}

function getEffectiveRazorpaySettings($cfg, $pdo) {
    $saved = rs_get_setting($cfg, $pdo, 'razorpay_settings', $cfg['razorpay_settings_file'], []);
    if (!is_array($saved)) $saved = [];
    $base = $cfg['razorpay'] ?? [];
    $keySecret = trim((string)($saved['key_secret'] ?? $base['key_secret'] ?? ''));
    return [
        'enabled'    => array_key_exists('enabled', $saved) ? (bool)$saved['enabled'] : !empty($base['enabled']),
        'key_id'     => trim((string)($saved['key_id'] ?? $base['key_id'] ?? '')),
        'has_secret' => $keySecret !== '',
    ];
}

function resolveCanonicalUnitPrice($CANONICAL_PRICES, $stampSize) {
    if (array_key_exists($stampSize, $CANONICAL_PRICES)) {
        return $CANONICAL_PRICES[$stampSize];
    }
    if (preg_match('/\(([^)]+)\)/', (string)$stampSize, $m)) {
        $inner = trim($m[1]);
        if (array_key_exists($inner, $CANONICAL_PRICES)) {
            return $CANONICAL_PRICES[$inner];
        }
    }
    foreach ($CANONICAL_PRICES as $k => $v) {
        if (stripos((string)$stampSize, $k) !== false) {
            return $v;
        }
    }
    return null;
}

function sendOrderEmailWithAttachment($cfg, $pdo, $order, $pngPath) {
    $em = getEffectiveEmailSettings($cfg, $pdo);
    if (empty($em['enabled'])) {
        return ['sent' => false, 'reason' => 'Email notifications disabled in Settings'];
    }
    $to = rs_clean_header($em['recipient_email']);
    if ($to === '' || !function_exists('mail')) {
        return ['sent' => false, 'reason' => 'PHP mail() unavailable'];
    }
    $host = preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
    $host = preg_replace('/[^a-zA-Z0-9.-]/', '', $host) ?: 'rsenterprises.local';
    $fromEmail = ($em['from_email'] === 'auto' || empty($em['from_email'])) ? ('noreply@' . $host) : rs_clean_header($em['from_email']);
    $fromName = rs_clean_header($em['from_name']);
    $typeLabel = $order['type'] ?? 'Stamp Order';
    $custName = $order['name'] ?? 'Customer';
    $subject = rs_clean_header("[R.S Enterprises] New {$typeLabel} from {$custName}");
    $boundary = 'RS_ENT_' . bin2hex(random_bytes(8));

    $headers = [
        'MIME-Version: 1.0',
        "From: {$fromName} <{$fromEmail}>",
        "Reply-To: {$to}",
        "Content-Type: multipart/mixed; boundary=\"{$boundary}\"",
    ];

    $linesHtml = '';
    if (!empty($order['textLines']) && is_array($order['textLines'])) {
        $items = array_map(function ($line, $idx) {
            return '<li><strong>Line ' . ($idx + 1) . ':</strong> ' . htmlspecialchars((string)$line, ENT_QUOTES, 'UTF-8') . '</li>';
        }, $order['textLines'], array_keys($order['textLines']));
        $linesHtml = '<ol style="margin:6px 0 0 18px;padding:0;">' . implode('', $items) . '</ol>';
    }

    $htmlBody = '<!doctype html><html><body style="font-family:Arial,sans-serif;color:#101828;line-height:1.55;">'
        . '<div style="max-width:620px;margin:0 auto;border:1px solid #e4e7ec;border-radius:10px;overflow:hidden;">'
        . '<div style="background:#0B1F3A;color:#ffffff;padding:16px 20px;">'
        . '<h2 style="margin:0;font-size:18px;">New ' . htmlspecialchars($typeLabel, ENT_QUOTES, 'UTF-8') . ' &mdash; R.S Enterprises</h2>'
        . '<p style="margin:4px 0 0;font-size:12px;color:#cbd5e1;">Order ID: ' . htmlspecialchars($order['id'], ENT_QUOTES, 'UTF-8') . ' &middot; ' . htmlspecialchars($order['createdAt'], ENT_QUOTES, 'UTF-8') . '</p>'
        . '</div><div style="padding:18px 20px;">'
        . '<p><strong>Customer:</strong> ' . htmlspecialchars($custName, ENT_QUOTES, 'UTF-8') . '<br>'
        . '<strong>Phone / WhatsApp:</strong> ' . htmlspecialchars((string)($order['phone'] ?? ''), ENT_QUOTES, 'UTF-8') . '<br>'
        . (!empty($order['company']) ? '<strong>Company:</strong> ' . htmlspecialchars((string)$order['company'], ENT_QUOTES, 'UTF-8') . '<br>' : '')
        . '<strong>Pickup / Delivery:</strong> ' . htmlspecialchars((string)($order['delivery'] ?? '-'), ENT_QUOTES, 'UTF-8') . '</p>'
        . (!empty($order['stampSize']) ? '<p><strong>Size / Type:</strong> ' . htmlspecialchars((string)$order['stampSize'], ENT_QUOTES, 'UTF-8')
            . (!empty($order['dimensions']) ? ' (' . htmlspecialchars((string)$order['dimensions'], ENT_QUOTES, 'UTF-8') . ')' : '') . '<br>'
            . '<strong>Stamp Kind:</strong> ' . htmlspecialchars((string)$order['stampKind'], ENT_QUOTES, 'UTF-8') . ' &middot; '
            . '<strong>Ink:</strong> ' . htmlspecialchars((string)$order['inkColor'], ENT_QUOTES, 'UTF-8') . '<br>'
            . '<strong>Qty:</strong> ' . htmlspecialchars((string)($order['quantity'] ?? '1'), ENT_QUOTES, 'UTF-8') . ' &middot; '
            . '<strong>Total:</strong> ' . htmlspecialchars((string)($order['totalPrice'] ?? '-'), ENT_QUOTES, 'UTF-8') . '</p>' : '')
        . ($linesHtml !== '' ? '<div style="background:#f7f9fc;border:1px solid #e4e7ec;padding:10px 14px;border-radius:8px;margin-bottom:12px;"><strong>Stamp Matter:</strong>' . $linesHtml . '</div>' : '')
        . '<pre style="background:#f7f9fc;border:1px solid #e4e7ec;padding:10px 14px;border-radius:8px;white-space:pre-wrap;font-family:Arial,sans-serif;font-size:13px;">'
        . htmlspecialchars((string)($order['details'] ?? $order['summary'] ?? ''), ENT_QUOTES, 'UTF-8') . '</pre>'
        . ($pngPath && file_exists($pngPath) ? '<p style="margin-top:12px;font-weight:bold;color:#15803D;">Stamp design PNG preview is attached.</p>' : '')
        . '</div></div></body></html>';

    $body = "--{$boundary}\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($htmlBody)) . "\r\n";
    if ($pngPath && file_exists($pngPath)) {
        $fileData = @file_get_contents($pngPath);
        if ($fileData !== false) {
            $body .= "--{$boundary}\r\nContent-Type: image/png; name=\"RS-Stamp-Design.png\"\r\nContent-Disposition: attachment; filename=\"RS-Stamp-Design.png\"\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($fileData)) . "\r\n";
        }
    }
    $body .= "--{$boundary}--\r\n";
    $ok = @mail($to, $subject, $body, implode("\r\n", $headers));
    return ['sent' => (bool)$ok, 'reason' => $ok ? 'Sent via PHP mail()' : 'mail() returned false'];
}

function listAllDesigns($cfg, $pdo) {
    if ($pdo) {
        $rows = $pdo->query('SELECT * FROM `customer_designs` ORDER BY `updated_at` DESC LIMIT 300')->fetchAll();
        return array_map(function ($r) {
            $state = json_decode((string)($r['design_state'] ?? '{}'), true);
            if (!is_array($state)) $state = [];
            $state['designRef'] = $r['design_ref'];
            $state['sizeId'] = $state['sizeId'] ?? $r['size_id'];
            $state['inkColor'] = $state['inkColor'] ?? $r['ink_color'];
            $state['stampKind'] = $state['stampKind'] ?? $r['stamp_kind'];
            $state['updatedAt'] = $r['updated_at'];
            return $state;
        }, $rows);
    }
    $raw = rs_read_json($cfg['designs_file'], []);
    $list = array_values($raw);
    usort($list, function ($a, $b) {
        return strcmp((string)($b['updatedAt'] ?? ''), (string)($a['updatedAt'] ?? ''));
    });
    return $list;
}

ensureStorage($cfg, $pdo);
$storageMode = $pdo ? 'mysql' : 'json';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $session = rs_require_auth($cfg);
    $isOwner = (($session['role'] ?? '') === 'owner');

    $customerNotes = rs_get_setting($cfg, $pdo, 'customer_notes', $cfg['customer_notes_file'], []);
    $readNotifications = rs_get_setting($cfg, $pdo, 'notifications_read', $cfg['notifications_file'], []);
    $siteConfig = rs_get_setting($cfg, $pdo, 'site_config', $cfg['site_config_file'], []);

    if ($pdo) {
        $orderRows = $pdo->query('SELECT * FROM `orders` ORDER BY `created_at` DESC LIMIT 500')->fetchAll();
        $b2bRows = $pdo->query('SELECT * FROM `b2b_quotes` ORDER BY `created_at` DESC LIMIT 300')->fetchAll();
        $logRows = $pdo->query('SELECT `at`, `action`, `detail`, `actor` FROM `activity_logs` ORDER BY `id` DESC LIMIT 250')->fetchAll();
        $orders = array_map('mapMysqlOrderRow', $orderRows);
        $b2bQuotes = array_map('mapMysqlB2BRow', $b2bRows);
    } else {
        $orders = rs_read_json($cfg['orders_file'], []);
        $b2bQuotes = rs_read_json($cfg['b2b_file'], []);
        $logRows = rs_read_json($cfg['activity_file'], []);
    }

    $payload = [
        'ok' => true,
        'storage' => $storageMode,
        'user' => [
            'username' => $session['username'] ?? 'owner',
            'actor' => $session['actor'] ?? 'Owner',
            'role' => $session['role'] ?? 'owner',
        ],
        'orders' => $orders,
        'b2bQuotes' => $b2bQuotes,
        'designs' => listAllDesigns($cfg, $pdo),
        'activityLogs' => $logRows,
        'customerNotes' => is_array($customerNotes) ? $customerNotes : [],
        'readNotifications' => is_array($readNotifications) ? $readNotifications : [],
        'siteConfig' => is_array($siteConfig) ? $siteConfig : [],
    ];

    if ($isOwner) {
        $payload['staff'] = listStaffSafe($cfg, $pdo);
        $payload['emailSettings'] = getEffectiveEmailSettings($cfg, $pdo);
        $payload['razorpaySettings'] = getEffectiveRazorpaySettings($cfg, $pdo);
    }

    rs_respond(200, $payload);
}

if ($method === 'POST') {
    $rawBody = file_get_contents('php://input');
    $data = $rawBody ? json_decode($rawBody, true) : null;
    if (!is_array($data)) {
        rs_respond(400, ['ok' => false, 'error' => 'Invalid JSON payload']);
    }
    if (!empty($data['website_hp'])) {
        rs_respond(400, ['ok' => false, 'error' => 'Rejected']);
    }

    $action = (string)($data['action'] ?? 'create_order');

    if ($action === 'login') {
        if (!checkRateLimit($cfg, $pdo, 20, 900)) {
            rs_respond(429, ['ok' => false, 'error' => 'Too many login attempts. Wait 15 minutes.']);
        }
        $username = strtolower(trim((string)($data['username'] ?? 'owner')));
        $pw = $data['password'] ?? $data['pin'] ?? '';

        if ($username === '' || $username === 'owner' || $username === 'admin') {
            if (!verifyOwnerPassword($cfg, $pdo, $pw)) {
                rs_respond(401, ['ok' => false, 'error' => 'Incorrect password']);
            }
            $userObj = ['username' => 'owner', 'actor' => 'Owner', 'role' => 'owner'];
        } else {
            $staff = verifyStaffLogin($cfg, $pdo, $username, $pw);
            if (!$staff) {
                rs_respond(401, ['ok' => false, 'error' => 'Incorrect username or password']);
            }
            $userObj = [
                'username' => $staff['username'],
                'actor' => $staff['fullName'],
                'role' => $staff['role'],
            ];
        }

        $token = rs_sign_token($cfg, array_merge($userObj, ['iat' => time(), 'exp' => time() + 8 * 3600]));
        rs_append_activity($cfg, $pdo, 'Admin Login', $userObj['actor'] . ' signed in', $userObj['actor']);
        rs_respond(200, ['ok' => true, 'token' => $token, 'storage' => $storageMode, 'user' => $userObj]);
    }

    if ($action === 'create_b2b') {
        if (!checkRateLimit($cfg, $pdo, 30, 900)) {
            rs_respond(429, ['ok' => false, 'error' => 'Rate limit exceeded. Please try again shortly.']);
        }
        $quoteId = preg_replace('/[^A-Za-z0-9_-]/', '', (string)($data['id'] ?? ('QT-' . date('Ymd-His'))));
        if ($quoteId === '') $quoteId = 'QT-' . date('Ymd-His');
        $now = gmdate('c');
        $quote = [
            'id' => $quoteId,
            'createdAt' => (string)($data['createdAt'] ?? $now),
            'updatedAt' => $now,
            'mode' => (string)($data['mode'] ?? 'B2B Bulk Quote'),
            'company' => trim((string)($data['company'] ?? '')),
            'contactName' => trim((string)($data['person'] ?? $data['contactName'] ?? '')),
            'phone' => trim((string)($data['phone'] ?? '')),
            'email' => trim((string)($data['email'] ?? '')),
            'gst' => trim((string)($data['gst'] ?? '')),
            'requiredDate' => trim((string)($data['requiredDate'] ?? '')),
            'leadStatus' => 'New Lead',
            'followUpDate' => '',
            'items' => is_array($data['items'] ?? null) ? array_values($data['items']) : [],
            'notes' => trim((string)($data['notes'] ?? '')),
            'sampleFile' => trim((string)($data['sampleFile'] ?? '')),
            'summary' => trim((string)($data['summary'] ?? '')),
        ];

        if ($pdo) {
            $stmt = $pdo->prepare(
                'INSERT INTO `b2b_quotes` (`id`, `created_at`, `updated_at`, `mode`, `company`, `contact_name`, `phone`, `email`, `gst_no`, `required_date`, `lead_status`, `follow_up_date`, `items_json`, `notes`, `sample_file`, `summary`)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE `updated_at` = VALUES(`updated_at`), `items_json` = VALUES(`items_json`), `notes` = VALUES(`notes`)'
            );
            $stmt->execute([
                $quote['id'], $quote['createdAt'], $quote['updatedAt'], $quote['mode'],
                $quote['company'], $quote['contactName'], $quote['phone'], $quote['email'],
                $quote['gst'], $quote['requiredDate'], $quote['leadStatus'], $quote['followUpDate'],
                json_encode($quote['items'], JSON_UNESCAPED_UNICODE), $quote['notes'],
                $quote['sampleFile'], $quote['summary'],
            ]);
        } else {
            $list = rs_read_json($cfg['b2b_file'], []);
            array_unshift($list, $quote);
            rs_write_json($cfg['b2b_file'], array_slice($list, 0, 300));
        }
        rs_append_activity($cfg, $pdo, 'B2B Quote', "{$quoteId} — {$quote['company']}", 'Customer');
        rs_respond(200, ['ok' => true, 'id' => $quoteId, 'storage' => $storageMode]);
    }

    if ($action !== 'create_order') {
        $session = rs_require_auth($cfg, $data);
        $actor = (string)($session['actor'] ?? 'Owner');
        $isOwner = (($session['role'] ?? '') === 'owner');

        if ($action === 'update_order' || $action === 'update_status') {
            $id = (string)($data['id'] ?? '');
            if ($id === '') rs_respond(400, ['ok' => false, 'error' => 'Missing order id']);
            $now = gmdate('c');

            if ($pdo) {
                $fields = ['`updated_at` = ?'];
                $params = [$now];
                if (!empty($data['status']) && in_array($data['status'], $VALID_STATUSES, true)) {
                    $fields[] = '`status` = ?';
                    $params[] = $data['status'];
                }
                if (!empty($data['approvalStatus'])) {
                    $fields[] = '`approval_status` = ?';
                    $params[] = (string)$data['approvalStatus'];
                }
                if (!empty($data['paymentStatus'])) {
                    $fields[] = '`payment_status` = ?';
                    $params[] = (string)$data['paymentStatus'];
                }
                if (isset($data['internalNotes'])) {
                    $fields[] = '`internal_notes` = ?';
                    $params[] = (string)$data['internalNotes'];
                }
                if (is_array($data['history'] ?? null)) {
                    $fields[] = '`history` = ?';
                    $params[] = json_encode($data['history'], JSON_UNESCAPED_UNICODE);
                }
                $params[] = $id;
                $stmt = $pdo->prepare('UPDATE `orders` SET ' . implode(', ', $fields) . ' WHERE `id` = ?');
                $stmt->execute($params);
            } else {
                $orders = rs_read_json($cfg['orders_file'], []);
                foreach ($orders as &$item) {
                    if (($item['id'] ?? '') === $id) {
                        if (!empty($data['status']) && in_array($data['status'], $VALID_STATUSES, true)) {
                            $item['status'] = $data['status'];
                        }
                        if (!empty($data['approvalStatus'])) $item['approvalStatus'] = (string)$data['approvalStatus'];
                        if (!empty($data['paymentStatus'])) $item['paymentStatus'] = (string)$data['paymentStatus'];
                        if (isset($data['internalNotes'])) $item['internalNotes'] = (string)$data['internalNotes'];
                        if (is_array($data['history'] ?? null)) $item['history'] = $data['history'];
                        $item['updatedAt'] = $now;
                    }
                }
                unset($item);
                rs_write_json($cfg['orders_file'], $orders);
            }
            rs_append_activity($cfg, $pdo, 'Order Updated', $id . (!empty($data['status']) ? ' -> ' . $data['status'] : ''), $actor);
            rs_respond(200, ['ok' => true]);
        }

        if ($action === 'update_b2b') {
            $id = (string)($data['id'] ?? '');
            if ($id === '') rs_respond(400, ['ok' => false, 'error' => 'Missing quote id']);
            $leadStatus = in_array((string)($data['leadStatus'] ?? ''), $VALID_LEAD_STATUSES, true)
                ? (string)$data['leadStatus']
                : 'New Lead';
            $followUpDate = substr(trim((string)($data['followUpDate'] ?? '')), 0, 32);
            $now = gmdate('c');

            if ($pdo) {
                $stmt = $pdo->prepare('UPDATE `b2b_quotes` SET `lead_status` = ?, `follow_up_date` = ?, `updated_at` = ? WHERE `id` = ?');
                $stmt->execute([$leadStatus, $followUpDate, $now, $id]);
            } else {
                $quotes = rs_read_json($cfg['b2b_file'], []);
                foreach ($quotes as &$q) {
                    if (($q['id'] ?? '') === $id) {
                        $q['leadStatus'] = $leadStatus;
                        $q['followUpDate'] = $followUpDate;
                        $q['updatedAt'] = $now;
                    }
                }
                unset($q);
                rs_write_json($cfg['b2b_file'], $quotes);
            }
            rs_append_activity($cfg, $pdo, 'B2B Updated', "{$id} -> {$leadStatus}", $actor);
            rs_respond(200, ['ok' => true]);
        }

        if ($action === 'delete_order') {
            $id = (string)($data['id'] ?? '');
            if ($pdo) {
                $stmt = $pdo->prepare('DELETE FROM `orders` WHERE `id` = ?');
                $stmt->execute([$id]);
            } else {
                $orders = array_values(array_filter(rs_read_json($cfg['orders_file'], []), function ($item) use ($id) {
                    return ($item['id'] ?? '') !== $id;
                }));
                rs_write_json($cfg['orders_file'], $orders);
            }
            rs_append_activity($cfg, $pdo, 'Order Deleted', $id, $actor);
            rs_respond(200, ['ok' => true]);
        }

        if ($action === 'clear_completed') {
            if ($pdo) {
                $pdo->exec("DELETE FROM `orders` WHERE `status` = 'Completed'");
            } else {
                $orders = array_values(array_filter(rs_read_json($cfg['orders_file'], []), function ($item) {
                    return ($item['status'] ?? '') !== 'Completed';
                }));
                rs_write_json($cfg['orders_file'], $orders);
            }
            rs_append_activity($cfg, $pdo, 'Orders Cleared', 'Completed orders cleared', $actor);
            rs_respond(200, ['ok' => true]);
        }

        if ($action === 'save_customer_note') {
            $phone = trim((string)($data['phone'] ?? ''));
            $note = trim((string)($data['note'] ?? ''));
            if ($phone === '') rs_respond(400, ['ok' => false, 'error' => 'Missing customer key']);
            $notes = rs_get_setting($cfg, $pdo, 'customer_notes', $cfg['customer_notes_file'], []);
            if (!is_array($notes)) $notes = [];
            $notes[$phone] = $note;
            rs_set_setting($cfg, $pdo, 'customer_notes', $notes, $cfg['customer_notes_file']);
            rs_append_activity($cfg, $pdo, 'Customer Note', $phone, $actor);
            rs_respond(200, ['ok' => true]);
        }

        if ($action === 'mark_notifications_read') {
            $ids = is_array($data['ids'] ?? null) ? array_values(array_unique(array_map('strval', $data['ids']))) : [];
            rs_set_setting($cfg, $pdo, 'notifications_read', array_slice($ids, 0, 500), $cfg['notifications_file']);
            rs_respond(200, ['ok' => true]);
        }

        if ($action === 'update_password' || $action === 'update_pin') {
            if (!$isOwner) rs_respond(403, ['ok' => false, 'error' => 'Only Owner can change the owner password']);
            $newPw = trim((string)($data['newPassword'] ?? $data['newPin'] ?? ''));
            if (strlen($newPw) < 6 || strlen($newPw) > 64) {
                rs_respond(400, ['ok' => false, 'error' => 'Password must be 6–64 characters']);
            }
            $hash = password_hash($newPw, PASSWORD_DEFAULT);
            $now = gmdate('c');
            if ($pdo) {
                $stmt = $pdo->prepare(
                    'INSERT INTO `admin_settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (?, ?, ?)
                     ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`), `updated_at` = VALUES(`updated_at`)'
                );
                $stmt->execute(['admin_password_hash', $hash, $now]);
            }
            rs_write_json($cfg['auth_file'], ['password_hash' => $hash, 'updatedAt' => $now], true);
            rs_append_activity($cfg, $pdo, 'Security Updated', 'Owner password hash updated', $actor);
            rs_respond(200, ['ok' => true]);
        }

        if ($action === 'save_staff') {
            if (!$isOwner) rs_respond(403, ['ok' => false, 'error' => 'Only Owner can manage staff accounts']);
            $username = preg_replace('/[^a-zA-Z0-9_.-]/', '', strtolower(trim((string)($data['username'] ?? ''))));
            $fullName = trim((string)($data['fullName'] ?? ''));
            $role = in_array((string)($data['role'] ?? ''), $VALID_STAFF_ROLES, true) ? (string)$data['role'] : 'Manager';
            $active = isset($data['active']) ? (bool)$data['active'] : true;
            $pw = trim((string)($data['password'] ?? ''));
            $now = gmdate('c');

            if ($username === '' || $username === 'owner' || $username === 'admin' || $fullName === '') {
                rs_respond(400, ['ok' => false, 'error' => 'Valid staff username and full name are required']);
            }

            if ($pdo) {
                $exists = $pdo->prepare('SELECT `id`, `password_hash` FROM `staff_users` WHERE `username` = ?');
                $exists->execute([$username]);
                $row = $exists->fetch();
                if ($row) {
                    $hash = $pw !== '' ? password_hash($pw, PASSWORD_DEFAULT) : $row['password_hash'];
                    $up = $pdo->prepare('UPDATE `staff_users` SET `full_name` = ?, `role` = ?, `password_hash` = ?, `active` = ?, `updated_at` = ? WHERE `id` = ?');
                    $up->execute([$fullName, $role, $hash, $active ? 1 : 0, $now, $row['id']]);
                } else {
                    if (strlen($pw) < 6) rs_respond(400, ['ok' => false, 'error' => 'New staff password must be at least 6 characters']);
                    $hash = password_hash($pw, PASSWORD_DEFAULT);
                    $ins = $pdo->prepare('INSERT INTO `staff_users` (`username`, `full_name`, `role`, `password_hash`, `active`, `created_at`, `updated_at`) VALUES (?, ?, ?, ?, ?, ?, ?)');
                    $ins->execute([$username, $fullName, $role, $hash, $active ? 1 : 0, $now, $now]);
                }
            } else {
                $list = rs_read_json($cfg['staff_file'], []);
                $found = false;
                foreach ($list as &$s) {
                    if (strtolower((string)($s['username'] ?? '')) === $username) {
                        $s['fullName'] = $fullName;
                        $s['role'] = $role;
                        $s['active'] = $active;
                        if ($pw !== '') $s['password_hash'] = password_hash($pw, PASSWORD_DEFAULT);
                        $s['updatedAt'] = $now;
                        $found = true;
                    }
                }
                unset($s);
                if (!$found) {
                    if (strlen($pw) < 6) rs_respond(400, ['ok' => false, 'error' => 'New staff password must be at least 6 characters']);
                    $list[] = [
                        'id' => 'STF-' . substr(bin2hex(random_bytes(3)), 0, 6),
                        'username' => $username,
                        'fullName' => $fullName,
                        'role' => $role,
                        'password_hash' => password_hash($pw, PASSWORD_DEFAULT),
                        'active' => $active,
                        'createdAt' => $now,
                        'updatedAt' => $now,
                    ];
                }
                rs_write_json($cfg['staff_file'], $list);
            }
            rs_append_activity($cfg, $pdo, 'Staff Updated', "{$username} ({$role})", $actor);
            rs_respond(200, ['ok' => true, 'staff' => listStaffSafe($cfg, $pdo)]);
        }

        if ($action === 'delete_staff') {
            if (!$isOwner) rs_respond(403, ['ok' => false, 'error' => 'Only Owner can remove staff']);
            $username = strtolower(trim((string)($data['username'] ?? '')));
            if ($pdo) {
                $stmt = $pdo->prepare('DELETE FROM `staff_users` WHERE LOWER(`username`) = ?');
                $stmt->execute([$username]);
            } else {
                $list = array_values(array_filter(rs_read_json($cfg['staff_file'], []), function ($s) use ($username) {
                    return strtolower((string)($s['username'] ?? '')) !== $username;
                }));
                rs_write_json($cfg['staff_file'], $list);
            }
            rs_append_activity($cfg, $pdo, 'Staff Removed', $username, $actor);
            rs_respond(200, ['ok' => true, 'staff' => listStaffSafe($cfg, $pdo)]);
        }

        if ($action === 'save_email_settings') {
            if (!$isOwner) rs_respond(403, ['ok' => false, 'error' => 'Only Owner can update email settings']);
            $em = [
                'recipient_email' => trim((string)($data['recipient_email'] ?? $cfg['recipient_email'])),
                'from_email'      => trim((string)($data['from_email'] ?? 'auto')),
                'from_name'       => trim((string)($data['from_name'] ?? $cfg['from_name'])),
                'enabled'         => isset($data['enabled']) ? (bool)$data['enabled'] : true,
            ];
            rs_set_setting($cfg, $pdo, 'email_settings', $em, $cfg['email_settings_file']);
            rs_append_activity($cfg, $pdo, 'Email Settings Updated', $em['recipient_email'], $actor);
            rs_respond(200, ['ok' => true, 'emailSettings' => $em]);
        }

        if ($action === 'save_razorpay_settings') {
            if (!$isOwner) rs_respond(403, ['ok' => false, 'error' => 'Only Owner can update Razorpay settings']);
            $prev = rs_get_setting($cfg, $pdo, 'razorpay_settings', $cfg['razorpay_settings_file'], []);
            if (!is_array($prev)) $prev = [];
            $newSecret = trim((string)($data['key_secret'] ?? ''));
            $rzp = [
                'enabled'    => isset($data['enabled']) ? (bool)$data['enabled'] : false,
                'key_id'     => trim((string)($data['key_id'] ?? '')),
                'key_secret' => $newSecret !== '' ? $newSecret : (string)($prev['key_secret'] ?? ''),
            ];
            rs_set_setting($cfg, $pdo, 'razorpay_settings', $rzp, $cfg['razorpay_settings_file']);
            rs_append_activity($cfg, $pdo, 'Razorpay Settings Updated', ($rzp['enabled'] ? 'Enabled' : 'Disabled') . ' (' . $rzp['key_id'] . ')', $actor);
            rs_respond(200, [
                'ok' => true,
                'razorpaySettings' => ['enabled' => $rzp['enabled'], 'key_id' => $rzp['key_id'], 'has_secret' => $rzp['key_secret'] !== ''],
            ]);
        }

        if ($action === 'test_email') {
            if (!$isOwner) rs_respond(403, ['ok' => false, 'error' => 'Only Owner can test email']);
            $testOrder = [
                'id' => 'TEST-' . date('His'),
                'createdAt' => gmdate('c'),
                'type' => 'Hostinger Email Test',
                'name' => 'R.S Enterprises Admin',
                'phone' => '+917814432355',
                'delivery' => 'System Test',
                'details' => 'Test email sent from R.S Enterprises Admin Panel on Hostinger.',
            ];
            $res = sendOrderEmailWithAttachment($cfg, $pdo, $testOrder, null);
            rs_append_activity($cfg, $pdo, 'Test Email', $res['reason'], $actor);
            rs_respond(200, ['ok' => $res['sent'], 'message' => $res['reason']]);
        }

        rs_respond(400, ['ok' => false, 'error' => 'Unknown action']);
    }

    // Create new public customer order
    if (!checkRateLimit($cfg, $pdo, 30, 900)) {
        rs_respond(429, ['ok' => false, 'error' => 'Rate limit exceeded. Please try again shortly.']);
    }

    $name = trim((string)($data['name'] ?? ''));
    $phone = trim((string)($data['phone'] ?? ''));
    if ($name === '' || $phone === '') {
        rs_respond(400, ['ok' => false, 'error' => 'Name and Phone are required']);
    }

    $orderId = 'ORD-' . date('Ymd-His') . '-' . substr(bin2hex(random_bytes(3)), 0, 6);
    $imageUrl = '';
    $savedPngPath = null;

    if (!empty($data['stampImage']) && strpos((string)$data['stampImage'], 'data:image/png;base64,') === 0) {
        $b64 = substr((string)$data['stampImage'], strlen('data:image/png;base64,'));
        $bin = base64_decode($b64, true);
        if ($bin !== false && strlen($bin) > 16 && strlen($bin) <= 4 * 1024 * 1024 && substr($bin, 0, 8) === "\x89PNG\r\n\x1a\n") {
            $safeFilename = $orderId . '.png';
            $targetPath = rtrim($cfg['uploads_dir'], '/\\') . DIRECTORY_SEPARATOR . $safeFilename;
            if (@file_put_contents($targetPath, $bin, LOCK_EX) !== false) {
                $savedPngPath = $targetPath;
                $imageUrl = rtrim($cfg['uploads_public_prefix'], '/') . '/' . $safeFilename;
            }
        }
    }

    $stampSize = (string)($data['stampSize'] ?? '');
    $qty = max(1, min(5000, (int)($data['quantity'] ?? 1)));
    $canonicalUnit = resolveCanonicalUnitPrice($CANONICAL_PRICES, $stampSize);
    $verifiedTotal = $canonicalUnit !== null ? ($canonicalUnit * $qty) : null;

    $unitPriceLabel = $canonicalUnit !== null ? ('₹' . $canonicalUnit . ' (M.R.P.)') : (string)($data['unitPrice'] ?? '');
    $totalPriceLabel = $verifiedTotal !== null ? ('₹' . $verifiedTotal . ' (M.R.P.)') : (string)($data['totalPrice'] ?? '');
    $now = gmdate('c');

    $order = [
        'id' => $orderId,
        'createdAt' => $now,
        'updatedAt' => $now,
        'status' => 'New Enquiry',
        'approvalStatus' => 'Pending',
        'paymentStatus' => 'Unpaid',
        'type' => (string)($data['type'] ?? 'Custom Stamp Order'),
        'name' => $name,
        'phone' => $phone,
        'email' => trim((string)($data['email'] ?? '')),
        'company' => trim((string)($data['company'] ?? '')),
        'delivery' => (string)($data['delivery'] ?? 'Shop Pickup'),
        'stampSize' => $stampSize,
        'dimensions' => (string)($data['dimensions'] ?? ''),
        'inkColor' => (string)($data['inkColor'] ?? ''),
        'stampKind' => (string)($data['stampKind'] ?? ''),
        'quantity' => $qty,
        'unitPrice' => $unitPriceLabel,
        'totalPrice' => $totalPriceLabel,
        'serverVerifiedTotal' => $verifiedTotal,
        'textLines' => is_array($data['textLines'] ?? null) ? array_values($data['textLines']) : [],
        'summary' => (string)($data['summary'] ?? ''),
        'details' => (string)($data['details'] ?? ''),
        'designRef' => (string)($data['designRef'] ?? ''),
        'imageUrl' => $imageUrl,
        'internalNotes' => '',
        'history' => [['at' => $now, 'status' => 'New Enquiry', 'note' => 'Submitted from website']],
    ];

    $emailResult = sendOrderEmailWithAttachment($cfg, $pdo, $order, $savedPngPath);
    $order['emailSent'] = $emailResult['sent'];
    $order['emailNote'] = $emailResult['reason'];

    if ($pdo) {
        $stmt = $pdo->prepare(
            'INSERT INTO `orders` (
                `id`, `created_at`, `updated_at`, `status`, `approval_status`, `payment_status`,
                `type`, `name`, `phone`, `email`, `company`, `delivery`, `stamp_size`, `dimensions`,
                `ink_color`, `stamp_kind`, `quantity`, `unit_price`, `total_price`, `server_verified_total`,
                `text_lines`, `summary`, `details`, `design_ref`, `image_url`, `internal_notes`, `history`,
                `email_sent`, `email_note`
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $order['id'], $order['createdAt'], $order['updatedAt'], $order['status'],
            $order['approvalStatus'], $order['paymentStatus'], $order['type'], $order['name'],
            $order['phone'], $order['email'], $order['company'], $order['delivery'],
            $order['stampSize'], $order['dimensions'], $order['inkColor'], $order['stampKind'],
            $order['quantity'], $order['unitPrice'], $order['totalPrice'], $order['serverVerifiedTotal'],
            json_encode($order['textLines'], JSON_UNESCAPED_UNICODE), $order['summary'],
            $order['details'], $order['designRef'], $order['imageUrl'], $order['internalNotes'],
            json_encode($order['history'], JSON_UNESCAPED_UNICODE),
            $order['emailSent'] ? 1 : 0, $order['emailNote'],
        ]);
    } else {
        $orders = rs_read_json($cfg['orders_file'], []);
        array_unshift($orders, $order);
        rs_write_json($cfg['orders_file'], array_slice($orders, 0, 500));
    }

    rs_append_activity($cfg, $pdo, 'Order Created', "{$orderId} — {$name}", 'Customer');

    rs_respond(200, [
        'ok' => true,
        'orderId' => $orderId,
        'imageUrl' => $imageUrl,
        'verifiedTotal' => $verifiedTotal,
        'emailSent' => $emailResult['sent'],
        'emailNote' => $emailResult['reason'],
        'storage' => $storageMode,
    ]);
}

rs_respond(405, ['ok' => false, 'error' => 'Method not allowed']);
