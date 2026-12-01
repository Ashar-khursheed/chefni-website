import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { SEED_PRODUCTS, tryGetDb } from "./db";
import {
  DEFAULT_PAYMENT_METHODS,
  type Availability,
  type Coupon,
  type Order,
  type OrderCustomer,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
  type PaymentMethodConfig,
  type PaymentStatus,
  type ProductFact,
  type StoreData,
  type StoreProduct,
  type StoreSettings,
} from "./store-types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

const FALLBACK_SEED: StoreData = {
  nextOrderSeq: 1001,
  settings: {
    deliveryFee: 200,
    freeDeliveryThreshold: 2000,
    whatsappNumber: "+923323533083",
    showAnnouncementBar: true,
    announcementBar:
      "Free delivery across Karachi on orders above Rs. 2,000 • Use code CHEFNI10 for 10% off!",
    acceptingOrders: true,
    bankDetails: "Meezan Bank • Account Title: Chefni Foods • IBAN: PK00MEZN0000000000000000",
    walletDetails: "EasyPaisa / JazzCash • 0332-3533083 (Chefni)",
    paymentMethods: DEFAULT_PAYMENT_METHODS,
  },
  coupons: [
    {
      id: "cpn_welcome10",
      code: "CHEFNI10",
      type: "percent",
      value: 10,
      minOrder: 500,
      active: true,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  orders: [],
  products: SEED_PRODUCTS.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    strapline: p.strapline,
    category: p.category,
    summary: p.summary,
    description: p.description,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    currency: "PKR",
    weight: p.weight,
    stock: p.stock,
    featured: Boolean(p.featured),
    active: Boolean(p.active),
    imageUrl: p.imageUrl,
    imageAlt: p.imageAlt,
    tone: p.tone,
    facts: p.facts,
    availability: p.availability,
    garnish: p.garnish,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  })),
};

async function readJsonFallback(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw) as StoreData;
    return {
      ...FALLBACK_SEED,
      ...parsed,
      settings: {
        ...FALLBACK_SEED.settings,
        ...(parsed.settings ?? {}),
        paymentMethods:
          Array.isArray(parsed.settings?.paymentMethods) &&
          parsed.settings.paymentMethods.length > 0
            ? parsed.settings.paymentMethods
            : structuredClone(DEFAULT_PAYMENT_METHODS),
      },
      products: Array.isArray(parsed.products) ? parsed.products : FALLBACK_SEED.products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : FALLBACK_SEED.coupons,
    };
  } catch {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(STORE_FILE, JSON.stringify(FALLBACK_SEED, null, 2), "utf-8");
    } catch {
      // read-only filesystem fallback
    }
    return structuredClone(FALLBACK_SEED);
  }
}

async function writeJsonFallback(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${STORE_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, STORE_FILE);
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback;
  if (typeof raw !== "string") return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function toIso(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  if (typeof val === "string") return new Date(val).toISOString();
  return new Date().toISOString();
}

function mapProductRow(row: RowDataPacket): StoreProduct {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    strapline: String(row.strapline ?? ""),
    category: String(row.category ?? "Frozen Foods"),
    summary: String(row.summary ?? ""),
    description: String(row.description ?? ""),
    price: Number(row.price ?? 0),
    compareAtPrice: row.compare_at_price != null ? Number(row.compare_at_price) : null,
    currency: "PKR",
    weight: String(row.weight ?? "450 g"),
    stock: Number(row.stock ?? 0),
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    imageUrl: String(row.image_url ?? "/images/products/noodle-bowl.webp"),
    imageAlt: String(row.image_alt ?? ""),
    tone: row.tone === "petal" ? "petal" : "blush",
    facts: safeParseJson<ProductFact[]>(row.facts_json, []),
    availability: safeParseJson<Availability[]>(row.availability_json, []),
    garnish: safeParseJson(row.garnish_json, undefined),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapCouponRow(row: RowDataPacket): Coupon {
  return {
    id: String(row.id),
    code: String(row.code),
    type: row.type === "fixed" ? "fixed" : "percent",
    value: Number(row.value ?? 0),
    minOrder: Number(row.min_order ?? 0),
    active: Boolean(row.active),
    createdAt: toIso(row.created_at),
  };
}

function mapSettingsRow(row: RowDataPacket): StoreSettings {
  const parsedMethods = safeParseJson<PaymentMethodConfig[]>(
    row.payment_methods_json,
    DEFAULT_PAYMENT_METHODS,
  );
  return {
    deliveryFee: Number(row.delivery_fee ?? 200),
    freeDeliveryThreshold: Number(row.free_delivery_threshold ?? 2000),
    whatsappNumber: String(row.whatsapp_number ?? "+923323533083"),
    showAnnouncementBar: Boolean(row.show_announcement_bar),
    announcementBar: String(row.announcement_bar ?? ""),
    acceptingOrders: Boolean(row.accepting_orders),
    bankDetails: String(row.bank_details ?? ""),
    walletDetails: String(row.wallet_details ?? ""),
    paymentMethods:
      Array.isArray(parsedMethods) && parsedMethods.length > 0
        ? parsedMethods
        : DEFAULT_PAYMENT_METHODS,
  };
}

function mapOrderRow(row: RowDataPacket, items: OrderItem[]): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    status: (row.status as OrderStatus) || "pending",
    paymentMethod: String(row.payment_method),
    paymentMethodLabel: row.payment_method_label ? String(row.payment_method_label) : undefined,
    paymentStatus: row.payment_status === "paid" ? "paid" : "unpaid",
    customer: {
      name: String(row.customer_name),
      phone: String(row.customer_phone),
      email: String(row.customer_email ?? ""),
      address: String(row.customer_address),
      area: String(row.customer_area),
      city: String(row.customer_city ?? "Karachi"),
      notes: String(row.customer_notes ?? ""),
    },
    items,
    subtotal: Number(row.subtotal ?? 0),
    deliveryFee: Number(row.delivery_fee ?? 0),
    discount: Number(row.discount ?? 0),
    total: Number(row.total ?? 0),
    couponCode: row.coupon_code ? String(row.coupon_code) : undefined,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export async function readStore(): Promise<StoreData> {
  const db = await tryGetDb();
  if (!db) return readJsonFallback();

  const [products, orders, coupons, settings] = await Promise.all([
    listProducts({ includeInactive: true }),
    listOrders(),
    listCoupons(),
    getStoreSettings(),
  ]);
  return {
    products,
    orders,
    coupons,
    settings,
    nextOrderSeq: 1001 + orders.length,
  };
}

/* ---------- PRODUCTS ---------- */

export async function listProducts(options?: { includeInactive?: boolean }): Promise<StoreProduct[]> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    return options?.includeInactive ? store.products : store.products.filter((p) => p.active);
  }
  const sql = options?.includeInactive
    ? "SELECT * FROM `products` ORDER BY `created_at` DESC"
    : "SELECT * FROM `products` WHERE `active` = 1 ORDER BY `created_at` DESC";
  const [rows] = await db.query<RowDataPacket[]>(sql);
  return rows.map(mapProductRow);
}

export async function getStoreProductBySlug(slug: string): Promise<StoreProduct | undefined> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    return store.products.find((p) => p.slug === slug);
  }
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM `products` WHERE `slug` = ? LIMIT 1",
    [slug],
  );
  return rows[0] ? mapProductRow(rows[0]) : undefined;
}

export async function getStoreProductById(id: string): Promise<StoreProduct | undefined> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    return store.products.find((p) => p.id === id);
  }
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM `products` WHERE `id` = ? LIMIT 1",
    [id],
  );
  return rows[0] ? mapProductRow(rows[0]) : undefined;
}

export type ProductInput = {
  name: string;
  slug?: string;
  strapline?: string;
  category?: string;
  summary: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  weight?: string;
  stock: number;
  featured?: boolean;
  active?: boolean;
  imageUrl: string;
  imageAlt?: string;
  tone?: "blush" | "petal";
  facts?: Array<{ label: string; value: string }>;
};

export async function createStoreProduct(input: ProductInput): Promise<StoreProduct> {
  const db = await tryGetDb();
  const baseSlug = slugify(input.slug || input.name) || `product-${Date.now()}`;
  const weight = (input.weight || "450 g").trim();
  const facts =
    input.facts && input.facts.length > 0
      ? input.facts.filter((f) => f.label.trim() && f.value.trim())
      : [
          { label: "Storage", value: "Keep frozen" },
          { label: "Pack size", value: weight },
          { label: "Grade", value: "Premium quality" },
        ];
  const availability: Availability[] = [
    { kind: "phone", note: "Order online for doorstep delivery in Karachi" },
  ];

  if (!db) {
    const store = await readJsonFallback();
    let uniqueSlug = baseSlug;
    let counter = 2;
    while (store.products.some((p) => p.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter++}`;
    }
    const now = new Date().toISOString();
    const product: StoreProduct = {
      id: `prod_${crypto.randomBytes(6).toString("hex")}`,
      slug: uniqueSlug,
      name: input.name.trim(),
      strapline: (input.strapline || "Chefni Kitchen").trim(),
      category: (input.category || "Frozen Foods").trim(),
      summary: input.summary.trim(),
      description: input.description.trim(),
      price: Math.max(0, Number(input.price) || 0),
      compareAtPrice:
        input.compareAtPrice && Number(input.compareAtPrice) > 0 ? Number(input.compareAtPrice) : null,
      currency: "PKR",
      weight,
      stock: Math.max(0, Math.floor(Number(input.stock) || 0)),
      featured: Boolean(input.featured),
      active: input.active !== undefined ? Boolean(input.active) : true,
      imageUrl: input.imageUrl.trim() || "/images/products/noodle-bowl.webp",
      imageAlt: (input.imageAlt || `Chefni ${input.name}`).trim(),
      tone: input.tone === "petal" ? "petal" : "blush",
      facts,
      availability,
      createdAt: now,
      updatedAt: now,
    };
    store.products.unshift(product);
    await writeJsonFallback(store);
    return product;
  }

  let uniqueSlug = baseSlug;
  let counter = 2;
  while (true) {
    const [existing] = await db.query<RowDataPacket[]>(
      "SELECT id FROM `products` WHERE `slug` = ? LIMIT 1",
      [uniqueSlug],
    );
    if (existing.length === 0) break;
    uniqueSlug = `${baseSlug}-${counter++}`;
  }

  const id = `prod_${crypto.randomBytes(6).toString("hex")}`;
  await db.query(
    `INSERT INTO \`products\` (
      id, slug, name, strapline, category, summary, description,
      price, compare_at_price, currency, weight, stock, featured, active,
      image_url, image_alt, tone, facts_json, availability_json, garnish_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PKR', ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    [
      id,
      uniqueSlug,
      input.name.trim(),
      (input.strapline || "Chefni Kitchen").trim(),
      (input.category || "Frozen Foods").trim(),
      input.summary.trim(),
      input.description.trim(),
      Math.max(0, Number(input.price) || 0),
      input.compareAtPrice && Number(input.compareAtPrice) > 0 ? Number(input.compareAtPrice) : null,
      weight,
      Math.max(0, Math.floor(Number(input.stock) || 0)),
      input.featured ? 1 : 0,
      input.active !== undefined ? (input.active ? 1 : 0) : 1,
      input.imageUrl.trim() || "/images/products/noodle-bowl.webp",
      (input.imageAlt || `Chefni ${input.name}`).trim(),
      input.tone === "petal" ? "petal" : "blush",
      JSON.stringify(facts),
      JSON.stringify(availability),
    ],
  );

  return (await getStoreProductById(id))!;
}

export async function updateStoreProduct(
  id: string,
  patch: Partial<ProductInput>,
): Promise<StoreProduct | null> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    const index = store.products.findIndex((p) => p.id === id);
    if (index === -1) return null;
    const existing = store.products[index];
    const updated: StoreProduct = {
      ...existing,
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      strapline: patch.strapline !== undefined ? patch.strapline.trim() : existing.strapline,
      category: patch.category !== undefined ? patch.category.trim() : existing.category,
      summary: patch.summary !== undefined ? patch.summary.trim() : existing.summary,
      description: patch.description !== undefined ? patch.description.trim() : existing.description,
      price: patch.price !== undefined ? Math.max(0, Number(patch.price) || 0) : existing.price,
      compareAtPrice:
        patch.compareAtPrice !== undefined
          ? patch.compareAtPrice && Number(patch.compareAtPrice) > 0
            ? Number(patch.compareAtPrice)
            : null
          : existing.compareAtPrice,
      weight: patch.weight !== undefined ? patch.weight.trim() : existing.weight,
      stock: patch.stock !== undefined ? Math.max(0, Math.floor(Number(patch.stock) || 0)) : existing.stock,
      featured: patch.featured !== undefined ? Boolean(patch.featured) : existing.featured,
      active: patch.active !== undefined ? Boolean(patch.active) : existing.active,
      imageUrl: patch.imageUrl !== undefined ? patch.imageUrl.trim() : existing.imageUrl,
      imageAlt: patch.imageAlt !== undefined ? patch.imageAlt.trim() : existing.imageAlt,
      tone: patch.tone !== undefined ? (patch.tone === "petal" ? "petal" : "blush") : existing.tone,
      facts:
        patch.facts !== undefined
          ? patch.facts.filter((f) => f.label.trim() && f.value.trim())
          : existing.facts,
      updatedAt: new Date().toISOString(),
    };
    store.products[index] = updated;
    await writeJsonFallback(store);
    return updated;
  }

  const existing = await getStoreProductById(id);
  if (!existing) return null;

  let nextSlug = existing.slug;
  if (patch.slug && slugify(patch.slug) !== existing.slug) {
    const candidate = slugify(patch.slug);
    if (candidate) {
      const [conflict] = await db.query<RowDataPacket[]>(
        "SELECT id FROM `products` WHERE `slug` = ? AND `id` != ? LIMIT 1",
        [candidate, id],
      );
      if (conflict.length === 0) nextSlug = candidate;
    }
  }

  const nextFacts =
    patch.facts !== undefined
      ? patch.facts.filter((f) => f.label.trim() && f.value.trim())
      : existing.facts;

  await db.query(
    `UPDATE \`products\` SET
      slug = ?, name = ?, strapline = ?, category = ?, summary = ?, description = ?,
      price = ?, compare_at_price = ?, weight = ?, stock = ?, featured = ?, active = ?,
      image_url = ?, image_alt = ?, tone = ?, facts_json = ?
     WHERE id = ?`,
    [
      nextSlug,
      patch.name !== undefined ? patch.name.trim() : existing.name,
      patch.strapline !== undefined ? patch.strapline.trim() : existing.strapline,
      patch.category !== undefined ? patch.category.trim() : existing.category,
      patch.summary !== undefined ? patch.summary.trim() : existing.summary,
      patch.description !== undefined ? patch.description.trim() : existing.description,
      patch.price !== undefined ? Math.max(0, Number(patch.price) || 0) : existing.price,
      patch.compareAtPrice !== undefined
        ? patch.compareAtPrice && Number(patch.compareAtPrice) > 0
          ? Number(patch.compareAtPrice)
          : null
        : existing.compareAtPrice ?? null,
      patch.weight !== undefined ? patch.weight.trim() : existing.weight,
      patch.stock !== undefined ? Math.max(0, Math.floor(Number(patch.stock) || 0)) : existing.stock,
      patch.featured !== undefined ? (patch.featured ? 1 : 0) : existing.featured ? 1 : 0,
      patch.active !== undefined ? (patch.active ? 1 : 0) : existing.active ? 1 : 0,
      patch.imageUrl !== undefined ? patch.imageUrl.trim() : existing.imageUrl,
      patch.imageAlt !== undefined ? patch.imageAlt.trim() : existing.imageAlt,
      patch.tone !== undefined ? (patch.tone === "petal" ? "petal" : "blush") : existing.tone,
      JSON.stringify(nextFacts),
      id,
    ],
  );

  return (await getStoreProductById(id)) ?? null;
}

export async function deleteStoreProduct(id: string): Promise<boolean> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    const prev = store.products.length;
    store.products = store.products.filter((p) => p.id !== id);
    if (store.products.length === prev) return false;
    await writeJsonFallback(store);
    return true;
  }
  const [res] = await db.query<ResultSetHeader>("DELETE FROM `products` WHERE `id` = ?", [id]);
  return res.affectedRows > 0;
}

/* ---------- COUPONS ---------- */

export async function listCoupons(): Promise<Coupon[]> {
  const db = await tryGetDb();
  if (!db) return (await readJsonFallback()).coupons;
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM `coupons` ORDER BY `created_at` DESC",
  );
  return rows.map(mapCouponRow);
}

export async function createCoupon(input: {
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder?: number;
}): Promise<Coupon> {
  const code = input.code.trim().toUpperCase().replace(/\s+/g, "");
  if (!code) throw new Error("Coupon code is required");

  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    if (store.coupons.some((c) => c.code === code)) throw new Error("Coupon code already exists");
    const coupon: Coupon = {
      id: `cpn_${crypto.randomBytes(5).toString("hex")}`,
      code,
      type: input.type === "fixed" ? "fixed" : "percent",
      value: Math.max(1, Number(input.value) || 0),
      minOrder: Math.max(0, Number(input.minOrder) || 0),
      active: true,
      createdAt: new Date().toISOString(),
    };
    store.coupons.unshift(coupon);
    await writeJsonFallback(store);
    return coupon;
  }

  const [existing] = await db.query<RowDataPacket[]>(
    "SELECT id FROM `coupons` WHERE `code` = ? LIMIT 1",
    [code],
  );
  if (existing.length > 0) throw new Error("Coupon code already exists");

  const id = `cpn_${crypto.randomBytes(5).toString("hex")}`;
  await db.query(
    "INSERT INTO `coupons` (id, code, type, value, min_order, active) VALUES (?, ?, ?, ?, ?, 1)",
    [id, code, input.type === "fixed" ? "fixed" : "percent", Math.max(1, Number(input.value) || 0), Math.max(0, Number(input.minOrder) || 0)],
  );

  const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM `coupons` WHERE id = ? LIMIT 1", [id]);
  return mapCouponRow(rows[0]);
}

export async function toggleCoupon(id: string): Promise<Coupon | null> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    const coupon = store.coupons.find((c) => c.id === id);
    if (!coupon) return null;
    coupon.active = !coupon.active;
    await writeJsonFallback(store);
    return coupon;
  }
  await db.query("UPDATE `coupons` SET `active` = IF(`active` = 1, 0, 1) WHERE `id` = ?", [id]);
  const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM `coupons` WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? mapCouponRow(rows[0]) : null;
}

export async function deleteCoupon(id: string): Promise<boolean> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    const prev = store.coupons.length;
    store.coupons = store.coupons.filter((c) => c.id !== id);
    if (store.coupons.length === prev) return false;
    await writeJsonFallback(store);
    return true;
  }
  const [res] = await db.query<ResultSetHeader>("DELETE FROM `coupons` WHERE `id` = ?", [id]);
  return res.affectedRows > 0;
}

export async function evaluateCoupon(
  code: string,
  subtotal: number,
): Promise<{ valid: boolean; discount: number; coupon?: Coupon; message: string }> {
  const coupons = await listCoupons();
  const normalized = code.trim().toUpperCase();
  const coupon = coupons.find((c) => c.code === normalized && c.active);
  if (!coupon) {
    return { valid: false, discount: 0, message: "Invalid or expired coupon code." };
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of Rs. ${coupon.minOrder.toLocaleString("en-PK")} required.`,
    };
  }
  const discount =
    coupon.type === "percent"
      ? Math.min(subtotal, Math.round((subtotal * coupon.value) / 100))
      : Math.min(subtotal, coupon.value);

  return {
    valid: true,
    discount,
    coupon,
    message:
      coupon.type === "percent"
        ? `${coupon.value}% discount applied!`
        : `Rs. ${coupon.value} discount applied!`,
  };
}

/* ---------- ORDERS ---------- */

async function fetchOrderItemsMap(orderIds: string[]): Promise<Map<string, OrderItem[]>> {
  const map = new Map<string, OrderItem[]>();
  if (orderIds.length === 0) return map;
  const db = await tryGetDb();
  if (!db) return map;
  const placeholders = orderIds.map(() => "?").join(",");
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT * FROM \`order_items\` WHERE \`order_id\` IN (${placeholders}) ORDER BY \`id\` ASC`,
    orderIds,
  );
  for (const row of rows) {
    const orderId = String(row.order_id);
    const list = map.get(orderId) ?? [];
    list.push({
      productId: String(row.product_id),
      slug: String(row.slug),
      name: String(row.name),
      price: Number(row.price),
      quantity: Number(row.quantity),
      weight: String(row.weight ?? ""),
      imageUrl: String(row.image_url ?? ""),
    });
    map.set(orderId, list);
  }
  return map;
}

export async function listOrders(): Promise<Order[]> {
  const db = await tryGetDb();
  if (!db) return (await readJsonFallback()).orders;
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM `orders` ORDER BY `created_at` DESC",
  );
  const ids = rows.map((r) => String(r.id));
  const itemsMap = await fetchOrderItemsMap(ids);
  return rows.map((r) => mapOrderRow(r, itemsMap.get(String(r.id)) ?? []));
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
  const target = orderNumber.trim().toUpperCase();
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    return store.orders.find((o) => o.orderNumber.toUpperCase() === target);
  }
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM `orders` WHERE UPPER(`order_number`) = ? LIMIT 1",
    [target],
  );
  if (!rows[0]) return undefined;
  const id = String(rows[0].id);
  const itemsMap = await fetchOrderItemsMap([id]);
  return mapOrderRow(rows[0], itemsMap.get(id) ?? []);
}

export async function createOrder(input: {
  customer: OrderCustomer;
  items: Array<{ productId: string; quantity: number }>;
  paymentMethod: PaymentMethod;
  couponCode?: string;
}): Promise<Order> {
  const db = await tryGetDb();
  const settings = await getStoreSettings();

  if (!settings.acceptingOrders) {
    throw new Error("Sorry, Chefni is temporarily not accepting online orders.");
  }
  if (!input.items || input.items.length === 0) {
    throw new Error("Your cart is empty.");
  }

  const enabledMethods = settings.paymentMethods.filter((m) => m.enabled);
  const chosenMethod = enabledMethods.find((m) => m.id === input.paymentMethod) ?? enabledMethods[0];
  if (!chosenMethod) {
    throw new Error("No payment method is currently enabled. Please contact Chefni.");
  }
  if (input.paymentMethod && !enabledMethods.some((m) => m.id === input.paymentMethod)) {
    throw new Error("Selected payment method is currently unavailable.");
  }

  if (!db) {
    const store = await readJsonFallback();
    const resolvedItems: OrderItem[] = [];
    let subtotal = 0;
    for (const reqItem of input.items) {
      const qty = Math.floor(Number(reqItem.quantity) || 0);
      if (qty <= 0) continue;
      const product = store.products.find((p) => p.id === reqItem.productId && p.active);
      if (!product) throw new Error("One of the products in your cart is no longer available.");
      if (product.stock < qty) throw new Error(`Only ${product.stock} pack(s) of ${product.name} left in stock.`);
      resolvedItems.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        quantity: qty,
        weight: product.weight,
        imageUrl: product.imageUrl,
      });
      subtotal += product.price * qty;
    }
    if (resolvedItems.length === 0) throw new Error("Please select at least one item.");
    let discount = 0;
    let appliedCoupon: string | undefined;
    if (input.couponCode && input.couponCode.trim()) {
      const result = await evaluateCoupon(input.couponCode, subtotal);
      if (result.valid) {
        discount = result.discount;
        appliedCoupon = result.coupon?.code;
      }
    }
    const afterDiscount = Math.max(0, subtotal - discount);
    const deliveryFee = afterDiscount >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
    const total = afterDiscount + deliveryFee;
    for (const item of resolvedItems) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (prod) prod.stock = Math.max(0, prod.stock - item.quantity);
    }
    const seq = store.nextOrderSeq || 1001;
    store.nextOrderSeq = seq + 1;
    const now = new Date().toISOString();
    const order: Order = {
      id: `ord_${crypto.randomBytes(6).toString("hex")}`,
      orderNumber: `CHF-${seq}`,
      status: "pending",
      paymentMethod: chosenMethod.id,
      paymentMethodLabel: chosenMethod.label,
      paymentStatus: "unpaid",
      customer: {
        name: input.customer.name.trim(),
        phone: input.customer.phone.trim(),
        email: input.customer.email?.trim() || "",
        address: input.customer.address.trim(),
        area: input.customer.area.trim(),
        city: input.customer.city?.trim() || "Karachi",
        notes: input.customer.notes?.trim() || "",
      },
      items: resolvedItems,
      subtotal,
      deliveryFee,
      discount,
      total,
      couponCode: appliedCoupon,
      createdAt: now,
      updatedAt: now,
    };
    store.orders.unshift(order);
    await writeJsonFallback(store);
    return order;
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const resolvedItems: OrderItem[] = [];
    let subtotal = 0;

    for (const reqItem of input.items) {
      const qty = Math.floor(Number(reqItem.quantity) || 0);
      if (qty <= 0) continue;

      const [prodRows] = await conn.query<RowDataPacket[]>(
        "SELECT * FROM `products` WHERE `id` = ? AND `active` = 1 FOR UPDATE",
        [reqItem.productId],
      );
      if (prodRows.length === 0) {
        throw new Error("One of the products in your cart is no longer available.");
      }
      const product = mapProductRow(prodRows[0]);
      if (product.stock < qty) {
        throw new Error(`Only ${product.stock} pack(s) of ${product.name} left in stock.`);
      }
      resolvedItems.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        quantity: qty,
        weight: product.weight,
        imageUrl: product.imageUrl,
      });
      subtotal += product.price * qty;
    }

    if (resolvedItems.length === 0) {
      throw new Error("Please select at least one item.");
    }

    let discount = 0;
    let appliedCoupon: string | undefined;
    if (input.couponCode && input.couponCode.trim()) {
      const result = await evaluateCoupon(input.couponCode, subtotal);
      if (result.valid) {
        discount = result.discount;
        appliedCoupon = result.coupon?.code;
      }
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const deliveryFee =
      afterDiscount >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
    const total = afterDiscount + deliveryFee;

    for (const item of resolvedItems) {
      await conn.query(
        "UPDATE `products` SET `stock` = GREATEST(0, `stock` - ?) WHERE `id` = ?",
        [item.quantity, item.productId],
      );
    }

    const [seqRows] = await conn.query<RowDataPacket[]>(
      "SELECT `next_order_seq` FROM `store_settings` WHERE `id` = 1 FOR UPDATE",
    );
    const seq = Number(seqRows[0]?.next_order_seq ?? 1001);
    await conn.query("UPDATE `store_settings` SET `next_order_seq` = ? WHERE `id` = 1", [seq + 1]);

    const orderId = `ord_${crypto.randomBytes(6).toString("hex")}`;
    const orderNumber = `CHF-${seq}`;

    await conn.query(
      `INSERT INTO \`orders\` (
        id, order_number, status, payment_method, payment_method_label, payment_status,
        customer_name, customer_phone, customer_email, customer_address, customer_area,
        customer_city, customer_notes, subtotal, delivery_fee, discount, total, coupon_code
      ) VALUES (?, ?, 'pending', ?, ?, 'unpaid', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        orderNumber,
        chosenMethod.id,
        chosenMethod.label,
        input.customer.name.trim(),
        input.customer.phone.trim(),
        input.customer.email?.trim() || "",
        input.customer.address.trim(),
        input.customer.area.trim(),
        input.customer.city?.trim() || "Karachi",
        input.customer.notes?.trim() || "",
        subtotal,
        deliveryFee,
        discount,
        total,
        appliedCoupon ?? null,
      ],
    );

    for (const item of resolvedItems) {
      await conn.query(
        `INSERT INTO \`order_items\` (
          order_id, product_id, slug, name, price, quantity, weight, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.slug,
          item.name,
          item.price,
          item.quantity,
          item.weight,
          item.imageUrl,
        ],
      );
    }

    await conn.commit();
    return (await getOrderByNumber(orderNumber))!;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateOrder(
  id: string,
  patch: { status?: OrderStatus; paymentStatus?: PaymentStatus },
): Promise<Order | null> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    const order = store.orders.find((o) => o.id === id);
    if (!order) return null;
    if (patch.status) {
      if (patch.status === "cancelled" && order.status !== "cancelled") {
        for (const item of order.items) {
          const prod = store.products.find((p) => p.id === item.productId);
          if (prod) prod.stock += item.quantity;
        }
      }
      order.status = patch.status;
    }
    if (patch.paymentStatus) order.paymentStatus = patch.paymentStatus;
    order.updatedAt = new Date().toISOString();
    await writeJsonFallback(store);
    return order;
  }

  const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM `orders` WHERE `id` = ? LIMIT 1", [
    id,
  ]);
  if (!rows[0]) return null;

  const currentStatus = String(rows[0].status) as OrderStatus;
  const nextStatus = patch.status ?? currentStatus;
  const nextPaymentStatus = patch.paymentStatus ?? (rows[0].payment_status as PaymentStatus);

  if (patch.status === "cancelled" && currentStatus !== "cancelled") {
    const itemsMap = await fetchOrderItemsMap([id]);
    for (const item of itemsMap.get(id) ?? []) {
      await db.query("UPDATE `products` SET `stock` = `stock` + ? WHERE `id` = ?", [
        item.quantity,
        item.productId,
      ]);
    }
  }

  await db.query(
    "UPDATE `orders` SET `status` = ?, `payment_status` = ? WHERE `id` = ?",
    [nextStatus, nextPaymentStatus, id],
  );

  const [updatedRows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM `orders` WHERE `id` = ? LIMIT 1",
    [id],
  );
  const itemsMap = await fetchOrderItemsMap([id]);
  return updatedRows[0] ? mapOrderRow(updatedRows[0], itemsMap.get(id) ?? []) : null;
}

export async function deleteOrder(id: string): Promise<boolean> {
  const db = await tryGetDb();
  if (!db) {
    const store = await readJsonFallback();
    const prev = store.orders.length;
    store.orders = store.orders.filter((o) => o.id !== id);
    if (store.orders.length === prev) return false;
    await writeJsonFallback(store);
    return true;
  }
  const [res] = await db.query<ResultSetHeader>("DELETE FROM `orders` WHERE `id` = ?", [id]);
  return res.affectedRows > 0;
}

/* ---------- SETTINGS ---------- */

export async function getStoreSettings(): Promise<StoreSettings> {
  const db = await tryGetDb();
  if (!db) return (await readJsonFallback()).settings;
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT * FROM `store_settings` WHERE `id` = 1 LIMIT 1",
  );
  if (!rows[0]) return FALLBACK_SEED.settings;
  return mapSettingsRow(rows[0]);
}

export async function updateStoreSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  const db = await tryGetDb();
  const current = await getStoreSettings();

  let nextPaymentMethods: PaymentMethodConfig[] = current.paymentMethods;
  if (Array.isArray(patch.paymentMethods)) {
    nextPaymentMethods = patch.paymentMethods
      .filter((m) => m && typeof m.label === "string" && m.label.trim().length > 0)
      .map((m) => ({
        id: (m.id || slugify(m.label) || `pay_${crypto.randomBytes(3).toString("hex")}`).trim(),
        label: m.label.trim(),
        description: (m.description || "").trim(),
        instructions: (m.instructions || "").trim(),
        enabled: Boolean(m.enabled),
      }));
  }

  const next: StoreSettings = {
    ...current,
    ...patch,
    paymentMethods: nextPaymentMethods,
    deliveryFee:
      patch.deliveryFee !== undefined
        ? Math.max(0, Number(patch.deliveryFee) || 0)
        : current.deliveryFee,
    freeDeliveryThreshold:
      patch.freeDeliveryThreshold !== undefined
        ? Math.max(0, Number(patch.freeDeliveryThreshold) || 0)
        : current.freeDeliveryThreshold,
    showAnnouncementBar:
      patch.showAnnouncementBar !== undefined
        ? Boolean(patch.showAnnouncementBar)
        : current.showAnnouncementBar,
    acceptingOrders:
      patch.acceptingOrders !== undefined
        ? Boolean(patch.acceptingOrders)
        : current.acceptingOrders,
  };

  if (!db) {
    const store = await readJsonFallback();
    store.settings = next;
    await writeJsonFallback(store);
    return next;
  }

  await db.query(
    `UPDATE \`store_settings\` SET
      delivery_fee = ?,
      free_delivery_threshold = ?,
      whatsapp_number = ?,
      show_announcement_bar = ?,
      announcement_bar = ?,
      accepting_orders = ?,
      bank_details = ?,
      wallet_details = ?,
      payment_methods_json = ?
     WHERE id = 1`,
    [
      next.deliveryFee,
      next.freeDeliveryThreshold,
      next.whatsappNumber,
      next.showAnnouncementBar ? 1 : 0,
      next.announcementBar,
      next.acceptingOrders ? 1 : 0,
      next.bankDetails,
      next.walletDetails,
      JSON.stringify(next.paymentMethods),
    ],
  );

  return getStoreSettings();
}
