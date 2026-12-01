import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

import type {
  Coupon,
  Order,
  OrderCustomer,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  StoreData,
  StoreProduct,
  StoreSettings,
} from "./store-types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

const DEFAULT_SEED: StoreData = {
  nextOrderSeq: 1001,
  settings: {
    deliveryFee: 200,
    freeDeliveryThreshold: 2000,
    whatsappNumber: "+923323533083",
    announcementBar: "Free delivery across Karachi on orders above Rs. 2,000 • Use code CHEFNI10 for 10% off!",
    acceptingOrders: true,
    bankDetails: "Meezan Bank • Account Title: Chefni Foods • IBAN: PK00MEZN0000000000000000",
    walletDetails: "EasyPaisa / JazzCash • 0332-3533083 (Chefni)",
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
  products: [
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
      compareAtPrice: null,
      currency: "PKR",
      weight: "450 g",
      stock: 48,
      featured: true,
      active: true,
      imageUrl: "/images/products/noodle-bowl.webp",
      imageAlt: "Serving suggestion: a bowl of stir-fried egg noodles with vegetables, lifted with chopsticks",
      tone: "blush",
      facts: [
        { label: "Ready", value: "Fully cooked" },
        { label: "Storage", value: "Frozen for convenience" },
        { label: "Pack size", value: "450 g" },
        { label: "Grade", value: "Premium quality" },
      ],
      availability: [{ kind: "store", name: "Fresh Basket", city: "Karachi", note: "Now in the freezer aisle" }],
      garnish: [
        { kind: "nest", left: "1%", top: "4%", size: "clamp(54px, 7vw, 110px)", fall: [-160, 300], rotate: [-30, 140], depth: 30 },
        { kind: "nest", left: "92%", top: "46%", size: "clamp(44px, 5vw, 84px)", fall: [-240, 380], rotate: [20, -160], depth: 22, className: "max-md:hidden" },
        { kind: "onion", left: "47%", top: "2%", size: "clamp(20px, 2.4vw, 36px)", fall: [-120, 460], rotate: [0, 240], depth: 16 },
        { kind: "carrot", left: "44%", top: "80%", size: "clamp(40px, 5vw, 76px)", fall: [-200, 180], rotate: [-20, 170], depth: 14, className: "max-md:hidden" },
        { kind: "sesame", left: "96%", top: "12%", size: "13px", fall: [-100, 520], rotate: [0, 340], depth: 10 },
        { kind: "chilli", left: "3%", top: "72%", size: "clamp(20px, 2.2vw, 32px)", fall: [-260, 240], rotate: [0, -220], depth: 18 },
      ],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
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
      currency: "PKR",
      weight: "500 g (4 Patties)",
      stock: 35,
      featured: true,
      active: true,
      imageUrl: "/images/products/patty-stack.webp",
      imageAlt: "Serving suggestion: a stack of three grilled beef burger patties on lettuce",
      tone: "petal",
      facts: [
        { label: "Made with", value: "Premium Beef" },
        { label: "Storage", value: "Keep frozen" },
        { label: "Taste", value: "Juicy and flavorful" },
        { label: "Good for", value: "Grill or pan" },
      ],
      availability: [{ kind: "phone", note: "Order online or call to find nearest stockist" }],
      garnish: [
        { kind: "patty", left: "90%", top: "2%", size: "clamp(58px, 7.5vw, 120px)", fall: [-160, 320], rotate: [20, -150], depth: 32 },
        { kind: "patty", left: "0%", top: "58%", size: "clamp(46px, 5.5vw, 92px)", fall: [-260, 360], rotate: [-25, 130], depth: 22, className: "max-md:hidden" },
        { kind: "onion", left: "50%", top: "4%", size: "clamp(20px, 2.4vw, 36px)", fall: [-120, 440], rotate: [0, -230], depth: 16 },
        { kind: "sesame", left: "4%", top: "10%", size: "13px", fall: [-100, 540], rotate: [10, 320], depth: 10 },
        { kind: "sesame", left: "55%", top: "88%", size: "12px", fall: [-300, 160], rotate: [-40, 280], depth: 10 },
        { kind: "chilli", left: "95%", top: "70%", size: "clamp(20px, 2.2vw, 32px)", fall: [-240, 260], rotate: [0, 210], depth: 18 },
      ],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function ensureStoreFile(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw) as StoreData;
    return {
      ...DEFAULT_SEED,
      ...parsed,
      settings: { ...DEFAULT_SEED.settings, ...(parsed.settings ?? {}) },
      products: Array.isArray(parsed.products) ? parsed.products : DEFAULT_SEED.products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : DEFAULT_SEED.coupons,
    };
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_FILE, JSON.stringify(DEFAULT_SEED, null, 2), "utf-8");
    return structuredClone(DEFAULT_SEED);
  }
}

async function writeStore(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${STORE_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, STORE_FILE);
}

export async function readStore(): Promise<StoreData> {
  return ensureStoreFile();
}

/* ---------- PRODUCTS ---------- */

export async function listProducts(options?: { includeInactive?: boolean }): Promise<StoreProduct[]> {
  const store = await readStore();
  if (options?.includeInactive) return store.products;
  return store.products.filter((p) => p.active);
}

export async function getStoreProductBySlug(slug: string): Promise<StoreProduct | undefined> {
  const store = await readStore();
  return store.products.find((p) => p.slug === slug);
}

export async function getStoreProductById(id: string): Promise<StoreProduct | undefined> {
  const store = await readStore();
  return store.products.find((p) => p.id === id);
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
  const store = await readStore();
  const baseSlug = slugify(input.slug || input.name) || `product-${Date.now()}`;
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
    weight: (input.weight || "450 g").trim(),
    stock: Math.max(0, Math.floor(Number(input.stock) || 0)),
    featured: Boolean(input.featured),
    active: input.active !== undefined ? Boolean(input.active) : true,
    imageUrl: input.imageUrl.trim() || "/images/products/noodle-bowl.webp",
    imageAlt: (input.imageAlt || `Chefni ${input.name}`).trim(),
    tone: input.tone === "petal" ? "petal" : "blush",
    facts:
      input.facts && input.facts.length > 0
        ? input.facts.filter((f) => f.label.trim() && f.value.trim())
        : [
            { label: "Storage", value: "Keep frozen" },
            { label: "Pack size", value: (input.weight || "450 g").trim() },
            { label: "Grade", value: "Premium quality" },
          ],
    availability: [{ kind: "phone", note: "Order online for doorstep delivery in Karachi" }],
    createdAt: now,
    updatedAt: now,
  };

  store.products.unshift(product);
  await writeStore(store);
  return product;
}

export async function updateStoreProduct(id: string, patch: Partial<ProductInput>): Promise<StoreProduct | null> {
  const store = await readStore();
  const index = store.products.findIndex((p) => p.id === id);
  if (index === -1) return null;

  const existing = store.products[index];
  let nextSlug = existing.slug;
  if (patch.slug && slugify(patch.slug) !== existing.slug) {
    const candidate = slugify(patch.slug);
    if (candidate && !store.products.some((p) => p.id !== id && p.slug === candidate)) {
      nextSlug = candidate;
    }
  }

  const updated: StoreProduct = {
    ...existing,
    slug: nextSlug,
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
  await writeStore(store);
  return updated;
}

export async function deleteStoreProduct(id: string): Promise<boolean> {
  const store = await readStore();
  const prevLen = store.products.length;
  store.products = store.products.filter((p) => p.id !== id);
  if (store.products.length === prevLen) return false;
  await writeStore(store);
  return true;
}

/* ---------- COUPONS ---------- */

export async function listCoupons(): Promise<Coupon[]> {
  const store = await readStore();
  return store.coupons;
}

export async function createCoupon(input: {
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder?: number;
}): Promise<Coupon> {
  const store = await readStore();
  const code = input.code.trim().toUpperCase().replace(/\s+/g, "");
  if (!code) throw new Error("Coupon code is required");
  if (store.coupons.some((c) => c.code === code)) {
    throw new Error("Coupon code already exists");
  }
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
  await writeStore(store);
  return coupon;
}

export async function toggleCoupon(id: string): Promise<Coupon | null> {
  const store = await readStore();
  const coupon = store.coupons.find((c) => c.id === id);
  if (!coupon) return null;
  coupon.active = !coupon.active;
  await writeStore(store);
  return coupon;
}

export async function deleteCoupon(id: string): Promise<boolean> {
  const store = await readStore();
  const prevLen = store.coupons.length;
  store.coupons = store.coupons.filter((c) => c.id !== id);
  if (store.coupons.length === prevLen) return false;
  await writeStore(store);
  return true;
}

export async function evaluateCoupon(
  code: string,
  subtotal: number,
): Promise<{ valid: boolean; discount: number; coupon?: Coupon; message: string }> {
  const store = await readStore();
  const normalized = code.trim().toUpperCase();
  const coupon = store.coupons.find((c) => c.code === normalized && c.active);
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

export async function listOrders(): Promise<Order[]> {
  const store = await readStore();
  return store.orders;
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
  const store = await readStore();
  const target = orderNumber.trim().toUpperCase();
  return store.orders.find((o) => o.orderNumber.toUpperCase() === target);
}

export async function createOrder(input: {
  customer: OrderCustomer;
  items: Array<{ productId: string; quantity: number }>;
  paymentMethod: PaymentMethod;
  couponCode?: string;
}): Promise<Order> {
  const store = await readStore();
  if (!store.settings.acceptingOrders) {
    throw new Error("Sorry, Chefni is temporarily not accepting online orders.");
  }
  if (!input.items || input.items.length === 0) {
    throw new Error("Your cart is empty.");
  }

  const resolvedItems: Order["items"] = [];
  let subtotal = 0;

  for (const reqItem of input.items) {
    const qty = Math.floor(Number(reqItem.quantity) || 0);
    if (qty <= 0) continue;
    const product = store.products.find((p) => p.id === reqItem.productId && p.active);
    if (!product) {
      throw new Error("One of the products in your cart is no longer available.");
    }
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
    afterDiscount >= store.settings.freeDeliveryThreshold ? 0 : store.settings.deliveryFee;
  const total = afterDiscount + deliveryFee;

  // Decrement stock
  for (const item of resolvedItems) {
    const prod = store.products.find((p) => p.id === item.productId);
    if (prod) {
      prod.stock = Math.max(0, prod.stock - item.quantity);
    }
  }

  const seq = store.nextOrderSeq || 1001;
  store.nextOrderSeq = seq + 1;
  const now = new Date().toISOString();

  const order: Order = {
    id: `ord_${crypto.randomBytes(6).toString("hex")}`,
    orderNumber: `CHF-${seq}`,
    status: "pending",
    paymentMethod: input.paymentMethod || "cod",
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
  await writeStore(store);
  return order;
}

export async function updateOrder(
  id: string,
  patch: { status?: OrderStatus; paymentStatus?: PaymentStatus },
): Promise<Order | null> {
  const store = await readStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) return null;

  if (patch.status) {
    // If transitioning to cancelled from non-cancelled, restock items
    if (patch.status === "cancelled" && order.status !== "cancelled") {
      for (const item of order.items) {
        const prod = store.products.find((p) => p.id === item.productId);
        if (prod) prod.stock += item.quantity;
      }
    }
    order.status = patch.status;
  }
  if (patch.paymentStatus) {
    order.paymentStatus = patch.paymentStatus;
  }
  order.updatedAt = new Date().toISOString();

  await writeStore(store);
  return order;
}

export async function deleteOrder(id: string): Promise<boolean> {
  const store = await readStore();
  const prevLen = store.orders.length;
  store.orders = store.orders.filter((o) => o.id !== id);
  if (store.orders.length === prevLen) return false;
  await writeStore(store);
  return true;
}

/* ---------- SETTINGS ---------- */

export async function getStoreSettings(): Promise<StoreSettings> {
  const store = await readStore();
  return store.settings;
}

export async function updateStoreSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  const store = await readStore();
  store.settings = {
    ...store.settings,
    ...patch,
    deliveryFee:
      patch.deliveryFee !== undefined
        ? Math.max(0, Number(patch.deliveryFee) || 0)
        : store.settings.deliveryFee,
    freeDeliveryThreshold:
      patch.freeDeliveryThreshold !== undefined
        ? Math.max(0, Number(patch.freeDeliveryThreshold) || 0)
        : store.settings.freeDeliveryThreshold,
  };
  await writeStore(store);
  return store.settings;
}
