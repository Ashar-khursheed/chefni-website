-- Chefni E-Commerce MySQL Schema
-- You can also import this file directly in phpMyAdmin,
-- or let the Next.js app auto-create and seed these tables on startup.

CREATE DATABASE IF NOT EXISTS `chefni_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `chefni_db`;

CREATE TABLE IF NOT EXISTS `products` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(160) NOT NULL UNIQUE,
  `name` VARCHAR(200) NOT NULL,
  `strapline` VARCHAR(200) NOT NULL DEFAULT '',
  `category` VARCHAR(120) NOT NULL DEFAULT 'Frozen Foods',
  `summary` TEXT NOT NULL,
  `description` TEXT NOT NULL,
  `price` INT NOT NULL DEFAULT 0,
  `compare_at_price` INT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'PKR',
  `weight` VARCHAR(80) NOT NULL DEFAULT '450 g',
  `stock` INT NOT NULL DEFAULT 0,
  `featured` TINYINT(1) NOT NULL DEFAULT 0,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `image_url` VARCHAR(500) NOT NULL,
  `image_alt` VARCHAR(300) NOT NULL DEFAULT '',
  `tone` VARCHAR(20) NOT NULL DEFAULT 'blush',
  `facts_json` LONGTEXT NOT NULL,
  `availability_json` LONGTEXT NOT NULL,
  `garnish_json` LONGTEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `order_number` VARCHAR(32) NOT NULL UNIQUE,
  `status` VARCHAR(32) NOT NULL DEFAULT 'pending',
  `payment_method` VARCHAR(64) NOT NULL,
  `payment_method_label` VARCHAR(160) NOT NULL DEFAULT '',
  `payment_status` VARCHAR(20) NOT NULL DEFAULT 'unpaid',
  `customer_name` VARCHAR(160) NOT NULL,
  `customer_phone` VARCHAR(40) NOT NULL,
  `customer_email` VARCHAR(160) NOT NULL DEFAULT '',
  `customer_address` TEXT NOT NULL,
  `customer_area` VARCHAR(120) NOT NULL,
  `customer_city` VARCHAR(80) NOT NULL DEFAULT 'Karachi',
  `customer_notes` TEXT NOT NULL,
  `subtotal` INT NOT NULL DEFAULT 0,
  `delivery_fee` INT NOT NULL DEFAULT 0,
  `discount` INT NOT NULL DEFAULT 0,
  `total` INT NOT NULL DEFAULT 0,
  `coupon_code` VARCHAR(64) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `order_id` VARCHAR(64) NOT NULL,
  `product_id` VARCHAR(64) NOT NULL,
  `slug` VARCHAR(160) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `price` INT NOT NULL,
  `quantity` INT NOT NULL,
  `weight` VARCHAR(80) NOT NULL DEFAULT '',
  `image_url` VARCHAR(500) NOT NULL DEFAULT '',
  KEY `idx_order_items_order_id` (`order_id`),
  CONSTRAINT `fk_order_items_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `coupons` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `code` VARCHAR(64) NOT NULL UNIQUE,
  `type` VARCHAR(20) NOT NULL DEFAULT 'percent',
  `value` INT NOT NULL,
  `min_order` INT NOT NULL DEFAULT 0,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `store_settings` (
  `id` TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
  `delivery_fee` INT NOT NULL DEFAULT 200,
  `free_delivery_threshold` INT NOT NULL DEFAULT 2000,
  `whatsapp_number` VARCHAR(40) NOT NULL DEFAULT '+923323533083',
  `show_announcement_bar` TINYINT(1) NOT NULL DEFAULT 1,
  `announcement_bar` TEXT NOT NULL,
  `accepting_orders` TINYINT(1) NOT NULL DEFAULT 1,
  `bank_details` TEXT NOT NULL,
  `wallet_details` TEXT NOT NULL,
  `payment_methods_json` LONGTEXT NOT NULL,
  `next_order_seq` INT NOT NULL DEFAULT 1001,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
