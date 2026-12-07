<?php
/**
 * R.S Enterprises — Hostinger MySQL (PDO) Helper
 * Connects to Hostinger MySQL when configured in api/config.php, ensures tables exist,
 * and falls back gracefully if MySQL is not yet configured.
 */

function rs_get_pdo($cfg) {
    static $cached = false;
    static $tried = false;

    if ($tried) {
        return $cached;
    }
    $tried = true;

    $db = $cfg['db'] ?? [];
    $mode = $db['use_mysql'] ?? 'auto';
    if ($mode === false || $mode === 'false') {
        $cached = null;
        return null;
    }

    $name = trim((string)($db['name'] ?? ''));
    $user = trim((string)($db['user'] ?? ''));
    $pass = (string)($db['pass'] ?? '');
    $host = trim((string)($db['host'] ?? 'localhost'));
    $port = (int)($db['port'] ?? 3306);
    $charset = trim((string)($db['charset'] ?? 'utf8mb4'));

    $isPlaceholder = ($name === '' || $user === '' ||
        strpos($name, 'YOUR_HOSTINGER_') === 0 ||
        strpos($user, 'YOUR_HOSTINGER_') === 0 ||
        strpos($pass, 'YOUR_HOSTINGER_') === 0);

    if ($mode === 'auto' && $isPlaceholder) {
        $cached = null;
        return null;
    }

    if (!class_exists('PDO') || !in_array('mysql', PDO::getAvailableDrivers(), true)) {
        $cached = null;
        return null;
    }

    try {
        $dsn = "mysql:host={$host};port={$port};dbname={$name};charset={$charset}";
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        rs_ensure_mysql_schema($pdo);
        $cached = $pdo;
        return $cached;
    } catch (Throwable $e) {
        $cached = null;
        return null;
    }
}

function rs_ensure_mysql_schema($pdo) {
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $schemaFile = __DIR__ . '/../database/hostinger_schema.sql';
    if (!file_exists($schemaFile)) return;

    try {
        $stmt1 = $pdo->query("SHOW TABLES LIKE 'orders'");
        $stmt2 = $pdo->query("SHOW TABLES LIKE 'staff_users'");
        if ($stmt1 && $stmt1->fetchColumn() && $stmt2 && $stmt2->fetchColumn()) {
            return;
        }
    } catch (Throwable $e) {
        // Proceed to run CREATE TABLE IF NOT EXISTS statements
    }

    $sql = @file_get_contents($schemaFile);
    if (!$sql) return;

    $sql = preg_replace('/^\s*--.*$/m', '', $sql);
    $statements = array_filter(array_map('trim', explode(';', $sql)));
    foreach ($statements as $stmtSql) {
        if ($stmtSql !== '') {
            $pdo->exec($stmtSql);
        }
    }
}
