-- ============================================================================
-- R.S ENTERPRISES (BADDI, H.P.) — HOSTINGER MYSQL / MARIADB SCHEMA
-- Import this file in Hostinger hPanel -> Databases -> phpMyAdmin -> Import
-- ============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` VARCHAR(64) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'New Enquiry',
  `approval_status` VARCHAR(64) NOT NULL DEFAULT 'Pending',
  `payment_status` VARCHAR(64) NOT NULL DEFAULT 'Unpaid',
  `type` VARCHAR(100) NOT NULL DEFAULT 'Custom Stamp Order',
  `name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(64) NOT NULL,
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `company` VARCHAR(180) NOT NULL DEFAULT '',
  `delivery` VARCHAR(120) NOT NULL DEFAULT 'Shop Pickup',
  `stamp_size` VARCHAR(64) NOT NULL DEFAULT '',
  `dimensions` VARCHAR(64) NOT NULL DEFAULT '',
  `ink_color` VARCHAR(64) NOT NULL DEFAULT '',
  `stamp_kind` VARCHAR(64) NOT NULL DEFAULT '',
  `quantity` INT NOT NULL DEFAULT 1,
  `unit_price` VARCHAR(64) NOT NULL DEFAULT '',
  `total_price` VARCHAR(64) NOT NULL DEFAULT '',
  `server_verified_total` DECIMAL(10,2) NULL DEFAULT NULL,
  `text_lines` LONGTEXT NOT NULL,
  `summary` TEXT NOT NULL,
  `details` LONGTEXT NOT NULL,
  `design_ref` VARCHAR(64) NOT NULL DEFAULT '',
  `image_url` VARCHAR(255) NOT NULL DEFAULT '',
  `internal_notes` TEXT NOT NULL,
  `history` LONGTEXT NOT NULL,
  `email_sent` TINYINT(1) NOT NULL DEFAULT 0,
  `email_note` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_orders_created_at` (`created_at`),
  KEY `idx_orders_status` (`status`),
  KEY `idx_orders_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `b2b_quotes` (
  `id` VARCHAR(64) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  `mode` VARCHAR(80) NOT NULL DEFAULT 'B2B Bulk Quote',
  `company` VARCHAR(180) NOT NULL,
  `contact_name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(64) NOT NULL,
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `gst_no` VARCHAR(64) NOT NULL DEFAULT '',
  `required_date` VARCHAR(40) NOT NULL DEFAULT '',
  `lead_status` VARCHAR(64) NOT NULL DEFAULT 'New Lead',
  `follow_up_date` VARCHAR(40) NOT NULL DEFAULT '',
  `items_json` LONGTEXT NOT NULL,
  `notes` TEXT NOT NULL,
  `sample_file` VARCHAR(255) NOT NULL DEFAULT '',
  `summary` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_b2b_created_at` (`created_at`),
  KEY `idx_b2b_lead_status` (`lead_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customer_designs` (
  `design_ref` VARCHAR(64) NOT NULL,
  `size_id` VARCHAR(64) NOT NULL DEFAULT 'Type-A',
  `ink_color` VARCHAR(40) NOT NULL DEFAULT 'blue',
  `stamp_kind` VARCHAR(40) NOT NULL DEFAULT 'pre-ink',
  `design_state` LONGTEXT NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`design_ref`),
  KEY `idx_designs_updated_at` (`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `activity_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `at` VARCHAR(40) NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `detail` TEXT NOT NULL,
  `actor` VARCHAR(80) NOT NULL DEFAULT 'System',
  PRIMARY KEY (`id`),
  KEY `idx_activity_at` (`at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_settings` (
  `setting_key` VARCHAR(64) NOT NULL,
  `setting_value` LONGTEXT NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `staff_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(64) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `role` VARCHAR(40) NOT NULL DEFAULT 'Manager',
  `password_hash` VARCHAR(255) NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_staff_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `rate_limits` (
  `ip` VARCHAR(64) NOT NULL,
  `timestamps_json` TEXT NOT NULL,
  `updated_at` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`ip`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
