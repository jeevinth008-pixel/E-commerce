-- ShopEase E-Commerce Database Schema
-- Database: shopease_db

CREATE DATABASE IF NOT EXISTS shopease_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE shopease_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name),
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Products Table
CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(180) NOT NULL,
  slug VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  image_url VARCHAR(500) NOT NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_slug (slug),
  KEY idx_products_category (category_id),
  KEY idx_products_price (price),
  KEY idx_products_featured (is_featured),
  KEY idx_products_name (name),
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT chk_products_price CHECK (price >= 0),
  CONSTRAINT chk_products_stock CHECK (stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Cart Items Table
CREATE TABLE IF NOT EXISTS cart_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cart_user_product (user_id, product_id),
  KEY idx_cart_user (user_id),
  KEY idx_cart_product (product_id),
  CONSTRAINT fk_cart_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_cart_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT chk_cart_quantity CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Orders Table
CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(191) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  shipping_address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(30) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'India',
  payment_method ENUM('Cash on Delivery') NOT NULL DEFAULT 'Cash on Delivery',
  status ENUM('Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled') NOT NULL DEFAULT 'Pending',
  total_amount DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_orders_user (user_id),
  KEY idx_orders_status (status),
  KEY idx_orders_created (created_at),
  CONSTRAINT fk_orders_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT chk_orders_total CHECK (total_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  product_name VARCHAR(180) NOT NULL,
  product_image VARCHAR(500) NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_order_items_order (order_id),
  KEY idx_order_items_product (product_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT chk_order_items_price CHECK (unit_price >= 0),
  CONSTRAINT chk_order_items_qty CHECK (quantity > 0),
  CONSTRAINT chk_order_items_subtotal CHECK (subtotal >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Initial Categories
INSERT INTO categories (name, slug, description) VALUES
  ('Electronics', 'electronics', 'Wireless audio, smart wearables, desk setups, and everyday tech.'),
  ('Fashion', 'fashion', 'Modern essentials, outerwear, footwear, and everyday accessories.'),
  ('Home & Living', 'home-living', 'Minimalist lighting, ceramic tableware, and workspace decor.'),
  ('Sports & Outdoors', 'sports-outdoors', 'Hydration gear, fitness essentials, and durable travel packs.')
ON DUPLICATE KEY UPDATE
  description = VALUES(description);

-- Seed Initial Products (referencing categories by slug)
INSERT INTO products (category_id, name, slug, description, price, stock, image_url, is_featured)
SELECT c.id, p.name, p.slug, p.description, p.price, p.stock, p.image_url, p.is_featured
FROM categories c
JOIN (
  SELECT 'electronics' AS cat_slug, 'Aura Studio Wireless Headphones' AS name, 'aura-studio-wireless-headphones' AS slug,
         'Active noise-cancelling over-ear headphones with 40-hour battery life, plush memory-foam cushions, and crisp studio-grade acoustic drivers.' AS description,
         12499.00 AS price, 28 AS stock, '/products/headphones.svg' AS image_url, 1 AS is_featured
  UNION ALL
  SELECT 'electronics', 'Pulse Pro Smartwatch', 'pulse-pro-smartwatch',
         'AMOLED fitness and lifestyle smartwatch featuring heart-rate monitoring, GPS tracking, 7-day battery endurance, and water resistance up to 50m.',
         16499.00, 19, '/products/smartwatch.svg', 1
  UNION ALL
  SELECT 'electronics', 'KeyCraft Mechanical Keyboard', 'keycraft-mechanical-keyboard',
         'Compact 75% wireless mechanical keyboard with hot-swappable tactile switches, aluminum frame, and dual Bluetooth / USB-C connectivity.',
         9999.00, 34, '/products/keyboard.svg', 1
  UNION ALL
  SELECT 'electronics', 'Lumen 4K USB-C Hub', 'lumen-4k-usb-c-hub',
         '7-in-1 anodized aluminum USB-C hub with 4K HDMI output, 100W Power Delivery pass-through, SD/microSD readers, and Gigabit Ethernet.',
         4499.00, 45, '/products/usbc-hub.svg', 0
  UNION ALL
  SELECT 'fashion', 'Nordic Minimalist Backpack', 'nordic-minimalist-backpack',
         'Weather-resistant 20L commuter backpack with padded 16-inch laptop sleeve, hidden passport pocket, and breathable contoured straps.',
         7499.00, 24, '/products/backpack.svg', 1
  UNION ALL
  SELECT 'fashion', 'Veloce Knit Running Sneakers', 'veloce-knit-running-sneakers',
         'Featherweight engineered-knit running shoes with responsive dual-density midsole cushioning and high-traction rubber outsole.',
         9499.00, 32, '/products/sneakers.svg', 0
  UNION ALL
  SELECT 'fashion', 'Classic Chronograph Watch', 'classic-chronograph-watch',
         'Brushed stainless steel timepiece with sapphire-coated mineral glass, Japanese quartz movement, and quick-release Italian leather strap.',
         13499.00, 14, '/products/watch.svg', 0
  UNION ALL
  SELECT 'home-living', 'Halo Smart Desk Lamp', 'halo-smart-desk-lamp',
         'Stepless dimming architectural LED desk lamp with adjustable color temperature (2700K-6500K), high CRI 95+ lighting, and wireless charging base.',
         6499.00, 22, '/products/desk-lamp.svg', 1
  UNION ALL
  SELECT 'home-living', 'Artisan Matte Ceramic Mug Set', 'artisan-matte-ceramic-mug-set',
         'Set of 4 handcrafted stoneware coffee mugs with satin matte glaze, ergonomic handle, and dishwasher-safe durability.',
         3499.00, 40, '/products/mug-set.svg', 0
  UNION ALL
  SELECT 'home-living', 'Breeze Ultrasonic Aroma Diffuser', 'breeze-ultrasonic-aroma-diffuser',
         'Whisper-quiet 300ml essential oil diffuser with warm ambient glow, auto shut-off safety, and minimalist ceramic-finish housing.',
         3999.00, 30, '/products/diffuser.svg', 0
  UNION ALL
  SELECT 'sports-outdoors', 'HydroPeak Insulated Flask 1L', 'hydropeak-insulated-flask-1l',
         'Double-wall vacuum-insulated 18/8 stainless steel water bottle that keeps drinks icy cold for 24 hours or piping hot for 12 hours.',
         2899.00, 60, '/products/flask.svg', 1
  UNION ALL
  SELECT 'sports-outdoors', 'ZenFlow Pro Yoga Mat', 'zenflow-pro-yoga-mat',
         '6mm high-density eco-friendly TPE exercise mat with dual-sided non-slip texture, alignment lines, and carry strap included.',
         4799.00, 26, '/products/yoga-mat.svg', 0
) p ON c.slug = p.cat_slug
ON DUPLICATE KEY UPDATE
  price = VALUES(price),
  description = VALUES(description);
