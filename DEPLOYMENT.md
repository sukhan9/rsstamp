# R.S Enterprises — Hostinger Deployment & Database Guide

This website is built for **Hostinger Shared / Premium Hosting (HTML/CSS/JS + PHP + MySQL)** — no Supabase, no Netlify, and no Node build step required.

---

## Verified Business Details Included
- **Business Name:** R.S Enterprises
- **Owner:** Sukhvinder Singh
- **Tagline:** Solutions of Marking, Coding & Printing
- **Address:** Village Katha, Opp. S P Office, Baddi-Brotiwala Road, Baddi, Himachal Pradesh 174103
- **Website:** `https://rsstamp.com`
- **Primary Phone & WhatsApp:** `+917814432355` (`https://wa.me/917814432355`)
- **Secondary Phone:** `+919501868925`
- **Email:** `bbrs355@gmail.com`
- **Hours:** Monday to Saturday 9:00 AM to 9:00 PM | Sunday 9:00 AM to 12:00 PM

---

## Step 1: Set Up the MySQL Database in Hostinger

1. Log into **Hostinger hPanel** and open **Websites → Manage** for your domain.
2. Go to **Databases → Management**.
3. Under **Create a New MySQL Database And Database User**:
   - Enter a database name (e.g., `rs_enterprises`) — Hostinger prefixes it automatically (e.g., `u123456789_rs_enterprises`).
   - Enter a MySQL username (e.g., `u123456789_admin`).
   - Set a strong password and save all three values.
   - Click **Create**.
4. *(Recommended)* Import the schema in **phpMyAdmin**:
   - In **Databases → Management**, click **Enter phpMyAdmin** next to your new database.
   - Click the **Import** tab → **Choose File** → select [`database/hostinger_schema.sql`](database/hostinger_schema.sql) → click **Import**.
   - This creates the 6 tables: `orders`, `b2b_quotes`, `customer_designs`, `activity_logs`, `admin_settings`, and `rate_limits`.
   - *(Note: [`api/db.php`](api/db.php) also runs `CREATE TABLE IF NOT EXISTS` automatically on first connection if the database is empty.)*

---

## Step 2: Configure `api/config.php`

Open [`api/config.php`](api/config.php) and update:

1. **MySQL Credentials** (from Step 1):
   ```php
   'db' => [
       'use_mysql' => 'auto',
       'host'      => 'localhost',
       'port'      => 3306,
       'name'      => 'u123456789_rs_enterprises',
       'user'      => 'u123456789_admin',
       'pass'      => 'YOUR_DB_PASSWORD',
       'charset'   => 'utf8mb4',
   ],
   ```
2. **Email Sending (`bbrs355@gmail.com`)**:
   - Create an email mailbox in **Hostinger hPanel → Emails** (e.g., `orders@rsstamp.com`).
   - Set `'from_email' => 'orders@rsstamp.com'` in [`api/config.php`](api/config.php) so `PHP mail()` delivers order notifications with attached `RS-Stamp-Design.png` previews reliably to Gmail.
3. **Session Secret**:
   - Replace `'hmac_secret'` in [`api/config.php`](api/config.php) with a long random string.

---

## Step 3: Upload Files to Hostinger

1. Open **Hostinger hPanel → File Manager → `public_html`**.
2. Upload the contents of this folder (or upload `rs-enterprises-website.zip` and click **Extract** directly inside `public_html`).
3. Verify directory structure inside `public_html/`:
   - `index.html`, `admin.html`, `creator.html`, `products.html`, `pharma-b2b.html`, `contact.html`, etc.
   - `api/` (`config.php`, `db.php`, `orders.php`, `designs.php`)
   - `database/` (`hostinger_schema.sql`, `.htaccess`)
   - `data/` (`.htaccess` — writable `755` for JSON fallback)
   - `uploads/orders/` (`.htaccess` — writable `755` for customer PNG previews)
   - `css/`, `js/`, `images/`

---

## Step 4: Access & Secure the Admin Panel

1. Open `https://rsstamp.com/admin.html` in your browser.
2. Sign in with the initial setup passcode: **`174103`**.
3. Check the status badge in the top-right header:
   - **`Backend: Hostinger PHP + MySQL`** confirms your MySQL database is active.
4. Go to **Website & Security → Update Server Admin Password** and set a strong new password (6–64 characters). It is stored as a salted bcrypt hash in MySQL (`admin_settings`) and `data/admin_auth.json`.
