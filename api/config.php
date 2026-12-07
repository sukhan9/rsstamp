<?php
/**
 * R.S Enterprises — Hostinger Configuration
 * ---------------------------------------------------------------------------
 * 1. Enter your Hostinger MySQL Database details in the 'db' section below.
 *    (Hostinger hPanel -> Databases -> Management -> Create New MySQL Database)
 * 2. Enter a mailbox created in Hostinger hPanel -> Emails in 'from_email'
 *    for reliable PHP mail() delivery to bbrs355@gmail.com.
 * 3. Change 'hmac_secret' to any long random string before going live.
 */

return [
    // Hostinger MySQL / MariaDB Database
    'db' => [
        'use_mysql' => 'auto',
        'host'      => 'localhost',
        'port'      => 3306,
        'name'      => 'YOUR_HOSTINGER_DB_NAME',
        'user'      => 'YOUR_HOSTINGER_DB_USER',
        'pass'      => 'YOUR_HOSTINGER_DB_PASSWORD',
        'charset'   => 'utf8mb4',
    ],

    // Email notifications (can also be overridden in Admin Panel -> Settings)
    'recipient_email' => 'bbrs355@gmail.com',
    'from_email'      => 'auto',
    'from_name'       => 'R.S Enterprises Website',

    // Razorpay Payment Gateway (can also be configured in Admin Panel -> Settings)
    'razorpay' => [
        'enabled'    => false,
        'key_id'     => '',
        'key_secret' => '',
    ],

    // Admin Panel security
    // Initial default login passcode is 174103 (Baddi PIN) until changed in Admin Panel -> Security.
    'admin_password_hash'  => '',
    'initial_setup_sha256' => 'bfa6652cc1b3e14444f8d230d9f743206bff6291efac28adb475adc42f2a16e8',
    'hmac_secret'          => 'rs-enterprises-baddi-hostinger-change-this-secret-key',

    // Fallback JSON file paths & upload directories
    'orders_file'            => __DIR__ . '/../data/orders.json',
    'designs_file'           => __DIR__ . '/../data/designs.json',
    'b2b_file'               => __DIR__ . '/../data/b2b_quotes.json',
    'activity_file'          => __DIR__ . '/../data/activity.json',
    'ratelimit_file'         => __DIR__ . '/../data/ratelimit.json',
    'auth_file'              => __DIR__ . '/../data/admin_auth.json',
    'staff_file'             => __DIR__ . '/../data/staff.json',
    'site_config_file'       => __DIR__ . '/../data/site_config.json',
    'email_settings_file'    => __DIR__ . '/../data/email_settings.json',
    'razorpay_settings_file' => __DIR__ . '/../data/razorpay_settings.json',
    'customer_notes_file'   => __DIR__ . '/../data/customer_notes.json',
    'notifications_file'    => __DIR__ . '/../data/notifications_read.json',
    'uploads_dir'           => __DIR__ . '/../uploads/orders',
    'uploads_public_prefix' => 'uploads/orders',
    'media_dir'             => __DIR__ . '/../uploads/media',
    'media_public_prefix'   => 'uploads/media',
];
