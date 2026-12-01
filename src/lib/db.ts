import mysql, { type Pool } from "mysql2/promise";

import { DEFAULT_PAYMENT_METHODS } from "./store-types";

const MYSQL_HOST = process.env.MYSQL_HOST || "127.0.0.1";
const MYSQL_PORT = Number(process.env.MYSQL_PORT || 3306);
const MYSQL_USER = process.env.MYSQL_USER || "root";
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD ?? "";
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || "chefni_db";

declare global {
  var __chefniMysqlPool: Pool | undefined;
  var __chefniMysqlInitPromise: Promise<void> | undefined;
  var __chefniLastDbError: string | undefined;
  var __chefniLastDbRetryAt: number | undefined;
}

export const SEED_PRODUCTS = [
  {
    id: "prod_plain_egg_noodles",
    slug: "plain-egg-noodles",
    name: "Plain Egg Noodles",
    strapline: "Slurp-worthy news",
    category: "Noodles",
    summary: "Fully cooked egg noodles, frozen for convenience, in a 450 g pack.",
    description:
      "Egg noodles that are already cooked and then frozen, so the slow part is done before the pack reaches your kitchen. They are plain on purpose: toss them with vegetables and soy for a stir-fry, or use them wherever a recipe calls for noodles.",
    price: 450,
    compareAtPrice: null as number | null,
    weight: "450 g",
    stock: 48,
    featured: 1,
    active: 1,
    imageUrl: "/images/products/noodle-bowl.webp",
    imageAlt: "Serving suggestion: a bowl of stir-fried egg noodles with vegetables, lifted with chopsticks",
    tone: "blush" as const,
    facts: [
      { label: "Ready", value: "Fully cooked" },
      { label: "Storage", value: "Frozen for convenience" },
      { label: "Pack size", value: "450 g" },
      { label: "Grade", value: "Premium quality" },
    ],
    availability: [{ kind: "store" as const, name: "Fresh Basket", city: "Karachi", note: "Now in the freezer aisle" }],
    garnish: [
      { kind: "nest" as const, left: "1%", top: "4%", size: "clamp(54px, 7vw, 110px)", fall: [-160, 300] as [number, number], rotate: [-30, 140] as [number, number], depth: 30 },
      { kind: "nest" as const, left: "92%", top: "46%", size: "clamp(44px, 5vw, 84px)", fall: [-240, 380] as [number, number], rotate: [20, -160] as [number, number], depth: 22, className: "max-md:hidden" },
      { kind: "onion" as const, left: "47%", top: "2%", size: "clamp(20px, 2.4vw, 36px)", fall: [-120, 460] as [number, number], rotate: [0, 240] as [number, number], depth: 16 },
      { kind: "carrot" as const, left: "44%", top: "80%", size: "clamp(40px, 5vw, 76px)", fall: [-200, 180] as [number, number], rotate: [-20, 170] as [number, number], depth: 14, className: "max-md:hidden" },
      { kind: "sesame" as const, left: "96%", top: "12%", size: "13px", fall: [-100, 520] as [number, number], rotate: [0, 340] as [number, number], depth: 10 },
      { kind: "chilli" as const, left: "3%", top: "72%", size: "clamp(20px, 2.2vw, 32px)", fall: [-260, 240] as [number, number], rotate: [0, -220] as [number, number], depth: 18 },
    ],
  },
  {
    id: "prod_beef_burger_patty",
    slug: "beef-burger-patty",
    name: "Beef Burger Patty",
    strapline: "For your anytime & everyday",
    category: "Burgers & Patties",
    summary: "Juicy, flavorful beef burger patties, kept frozen until you are ready to cook.",
    description:
      "Beef patties made for the grill, the pan and the weeknight in between. Juicy, flavorful and always delicious, they stay in the freezer until the buns are ready.",
    price: 850,
    compareAtPrice: 950,
    weight: "500 g (4 Patties)",
    stock: 35,
    featured: 1,
    active: 1,
    imageUrl: "/images/products/patty-stack.webp",
    imageAlt: "Serving suggestion: a stack of three grilled beef burger patties on lettuce",
    tone: "petal" as const,
    facts: [
      { label: "Made with", value: "Premium Beef" },
      { label: "Storage", value: "Keep frozen" },
      { label: "Taste", value: "Juicy and flavorful" },
      { label: "Good for", value: "Grill or pan" },
    ],
    availability: [{ kind: "phone" as const, note: "Order online or call to find nearest stockist" }],
    garnish: [
      { kind: "patty" as const, left: "90%", top: "2%", size: "clamp(58px, 7.5vw, 120px)", fall: [-160, 320] as [number, number], rotate: [20, -150] as [number, number], depth: 32 },
      { kind: "patty" as const, left: "0%", top: "58%", size: "clamp(46px, 5.5vw, 92px)", fall: [-260, 360] as [number, number], rotate: [-25, 130] as [number, number], depth: 22, className: "max-md:hidden" },
      { kind: "onion" as const, left: "50%", top: "4%", size: "clamp(20px, 2.4vw, 36px)", fall: [-120, 440] as [number, number], rotate: [0, -230] as [number, number], depth: 16 },
      { kind: "sesame" as const, left: "4%", top: "10%", size: "13px", fall: [-100, 540] as [number, number], rotate: [10, 320] as [number, number], depth: 10 },
      { kind: "sesame" as const, left: "55%", top: "88%", size: "12px", fall: [-300, 160] as [number, number], rotate: [-40, 280] as [number, number], depth: 10 },
      { kind: "chilli" as const, left: "95%", top: "70%", size: "clamp(20px, 2.2vw, 32px)", fall: [-240, 260] as [number, number], rotate: [0, 210] as [number, number], depth: 18 },
    ],
  },
];

function createPool(): Pool {
  if (process.env.DATABASE_URL) {
    return mysql.createPool({
      uri: process.env.DATABASE_URL,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 4000,
    });
  }
  return mysql.createPool({
    host: MYSQL_HOST,
    port: MYSQL_PORT,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    database: MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    connectTimeout: 4000,
  });
}

async function initializeDatabase(): Promise<void> {
  // 1. Ensure database exists locally; on managed hosts (e.g. Hostinger) the DB is pre-created
  if (!process.env.DATABASE_URL) {
    try {
      const bootstrap = await mysql.createConnection({
        host: MYSQL_HOST,
        port: MYSQL_PORT,
        user: MYSQL_USER,
        password: MYSQL_PASSWORD,
        connectTimeout: 4000,
      });
      try {
        await bootstrap.query(
          `CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
        );
      } finally {
        await bootstrap.end();
      }
    } catch {
      // Proceed directly to the pre-created database pool
    }
  }

  const pool = globalThis.__chefniMysqlPool ?? createPool();
  globalThis.__chefniMysqlPool = pool;

  // Test connection first
  await pool.query("SELECT 1");

  // 2. Create tables if they do not exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`products\` (
      \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
      \`slug\` VARCHAR(160) NOT NULL UNIQUE,
      \`name\` VARCHAR(200) NOT NULL,
      \`strapline\` VARCHAR(200) NOT NULL DEFAULT '',
      \`category\` VARCHAR(120) NOT NULL DEFAULT 'Frozen Foods',
      \`summary\` TEXT NOT NULL,
      \`description\` TEXT NOT NULL,
      \`price\` INT NOT NULL DEFAULT 0,
      \`compare_at_price\` INT NULL,
      \`currency\` VARCHAR(10) NOT NULL DEFAULT 'PKR',
      \`weight\` VARCHAR(80) NOT NULL DEFAULT '450 g',
      \`stock\` INT NOT NULL DEFAULT 0,
      \`featured\` TINYINT(1) NOT NULL DEFAULT 0,
      \`active\` TINYINT(1) NOT NULL DEFAULT 1,
      \`image_url\` VARCHAR(500) NOT NULL,
      \`image_alt\` VARCHAR(300) NOT NULL DEFAULT '',
      \`tone\` VARCHAR(20) NOT NULL DEFAULT 'blush',
      \`facts_json\` LONGTEXT NOT NULL,
      \`availability_json\` LONGTEXT NOT NULL,
      \`garnish_json\` LONGTEXT NULL,
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`orders\` (
      \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
      \`order_number\` VARCHAR(32) NOT NULL UNIQUE,
      \`status\` VARCHAR(32) NOT NULL DEFAULT 'pending',
      \`payment_method\` VARCHAR(64) NOT NULL,
      \`payment_method_label\` VARCHAR(160) NOT NULL DEFAULT '',
      \`payment_status\` VARCHAR(20) NOT NULL DEFAULT 'unpaid',
      \`customer_name\` VARCHAR(160) NOT NULL,
      \`customer_phone\` VARCHAR(40) NOT NULL,
      \`customer_email\` VARCHAR(160) NOT NULL DEFAULT '',
      \`customer_address\` TEXT NOT NULL,
      \`customer_area\` VARCHAR(120) NOT NULL,
      \`customer_city\` VARCHAR(80) NOT NULL DEFAULT 'Karachi',
      \`customer_notes\` TEXT NOT NULL,
      \`subtotal\` INT NOT NULL DEFAULT 0,
      \`delivery_fee\` INT NOT NULL DEFAULT 0,
      \`discount\` INT NOT NULL DEFAULT 0,
      \`total\` INT NOT NULL DEFAULT 0,
      \`coupon_code\` VARCHAR(64) NULL,
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`order_items\` (
      \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      \`order_id\` VARCHAR(64) NOT NULL,
      \`product_id\` VARCHAR(64) NOT NULL,
      \`slug\` VARCHAR(160) NOT NULL,
      \`name\` VARCHAR(200) NOT NULL,
      \`price\` INT NOT NULL,
      \`quantity\` INT NOT NULL,
      \`weight\` VARCHAR(80) NOT NULL DEFAULT '',
      \`image_url\` VARCHAR(500) NOT NULL DEFAULT '',
      KEY \`idx_order_items_order_id\` (\`order_id\`),
      CONSTRAINT \`fk_order_items_order\`
        FOREIGN KEY (\`order_id\`) REFERENCES \`orders\`(\`id\`)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`coupons\` (
      \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
      \`code\` VARCHAR(64) NOT NULL UNIQUE,
      \`type\` VARCHAR(20) NOT NULL DEFAULT 'percent',
      \`value\` INT NOT NULL,
      \`min_order\` INT NOT NULL DEFAULT 0,
      \`active\` TINYINT(1) NOT NULL DEFAULT 1,
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`store_settings\` (
      \`id\` TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
      \`delivery_fee\` INT NOT NULL DEFAULT 200,
      \`free_delivery_threshold\` INT NOT NULL DEFAULT 2000,
      \`whatsapp_number\` VARCHAR(40) NOT NULL DEFAULT '+923323533083',
      \`show_announcement_bar\` TINYINT(1) NOT NULL DEFAULT 1,
      \`announcement_bar\` TEXT NOT NULL,
      \`accepting_orders\` TINYINT(1) NOT NULL DEFAULT 1,
      \`bank_details\` TEXT NOT NULL,
      \`wallet_details\` TEXT NOT NULL,
      \`payment_methods_json\` LONGTEXT NOT NULL,
      \`next_order_seq\` INT NOT NULL DEFAULT 1001,
      \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // 3. Seed settings row if missing
  await pool.query(
    `INSERT IGNORE INTO \`store_settings\` (
      id, delivery_fee, free_delivery_threshold, whatsapp_number,
      show_announcement_bar, announcement_bar, accepting_orders,
      bank_details, wallet_details, payment_methods_json, next_order_seq
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      200,
      2000,
      "+923323533083",
      1,
      "Free delivery across Karachi on orders above Rs. 2,000 • Use code CHEFNI10 for 10% off!",
      1,
      "Meezan Bank • Account Title: Chefni Foods • IBAN: PK00MEZN0000000000000000",
      "EasyPaisa / JazzCash • 0332-3533083 (Chefni)",
      JSON.stringify(DEFAULT_PAYMENT_METHODS),
      1001,
    ],
  );

  // 4. Seed initial products if products table is empty
  const [prodCountRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM `products`",
  );
  if (Number(prodCountRows[0]?.cnt ?? 0) === 0) {
    for (const p of SEED_PRODUCTS) {
      await pool.query(
        `INSERT INTO \`products\` (
          id, slug, name, strapline, category, summary, description,
          price, compare_at_price, currency, weight, stock, featured, active,
          image_url, image_alt, tone, facts_json, availability_json, garnish_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PKR', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.slug,
          p.name,
          p.strapline,
          p.category,
          p.summary,
          p.description,
          p.price,
          p.compareAtPrice,
          p.weight,
          p.stock,
          p.featured,
          p.active,
          p.imageUrl,
          p.imageAlt,
          p.tone,
          JSON.stringify(p.facts),
          JSON.stringify(p.availability),
          JSON.stringify(p.garnish),
        ],
      );
    }
  }

  // 5. Seed welcome coupon if coupons table is empty
  const [cpnCountRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM `coupons`",
  );
  if (Number(cpnCountRows[0]?.cnt ?? 0) === 0) {
    await pool.query(
      `INSERT IGNORE INTO \`coupons\` (id, code, type, value, min_order, active)
       VALUES ('cpn_welcome10', 'CHEFNI10', 'percent', 10, 500, 1)`,
    );
  }

  globalThis.__chefniLastDbError = undefined;
}

/**
 * Returns the MySQL pool if reachable, or null if MySQL is offline/misconfigured
 * (so the app can safely fall back to local JSON storage instead of crashing with 500).
 */
export async function tryGetDb(): Promise<Pool | null> {
  // Back off for 5 seconds after a failed connection attempt so pages stay instant
  if (
    !globalThis.__chefniMysqlInitPromise &&
    globalThis.__chefniLastDbRetryAt &&
    Date.now() < globalThis.__chefniLastDbRetryAt
  ) {
    return null;
  }

  try {
    if (!globalThis.__chefniMysqlInitPromise) {
      globalThis.__chefniMysqlInitPromise = initializeDatabase().catch((err) => {
        globalThis.__chefniMysqlInitPromise = undefined;
        globalThis.__chefniLastDbError = err instanceof Error ? err.message : String(err);
        globalThis.__chefniLastDbRetryAt = Date.now() + 5000;
        throw err;
      });
    }
    await globalThis.__chefniMysqlInitPromise;
    return globalThis.__chefniMysqlPool ?? null;
  } catch (err) {
    globalThis.__chefniLastDbError = err instanceof Error ? err.message : String(err);
    return null;
  }
}

export async function getDbStatus(): Promise<{
  connected: boolean;
  database: string;
  host: string;
  error?: string;
}> {
  const pool = await tryGetDb();
  if (pool) {
    return {
      connected: true,
      database: MYSQL_DATABASE,
      host: process.env.DATABASE_URL ? "DATABASE_URL" : `${MYSQL_HOST}:${MYSQL_PORT}`,
    };
  }
  return {
    connected: false,
    database: MYSQL_DATABASE,
    host: process.env.DATABASE_URL ? "DATABASE_URL" : `${MYSQL_HOST}:${MYSQL_PORT}`,
    error: globalThis.__chefniLastDbError || "Unable to connect to MySQL server.",
  };
}
