import type { FoodItem } from "@/components/food/floating-food";

export type Availability =
  | { kind: "store"; name: string; city: string; note?: string }
  | { kind: "phone"; note: string };

export type ProductFact = {
  label: string;
  value: string;
};

export type StoreProduct = {
  id: string;
  slug: string;
  name: string;
  strapline: string;
  category: string;
  summary: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  currency: "PKR";
  weight: string;
  stock: number;
  featured: boolean;
  active: boolean;
  imageUrl: string;
  imageAlt: string;
  tone: "blush" | "petal";
  facts: ProductFact[];
  availability: Availability[];
  garnish?: FoodItem[];
  createdAt: string;
  updatedAt: string;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentMethod = string;
export type PaymentStatus = "unpaid" | "paid";

export type PaymentMethodConfig = {
  id: string;
  label: string;
  description: string;
  instructions: string;
  enabled: boolean;
};

export type OrderItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  quantity: number;
  weight: string;
  imageUrl: string;
};

export type OrderCustomer = {
  name: string;
  phone: string;
  email?: string;
  address: string;
  area: string;
  city: string;
  notes?: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentMethodLabel?: string;
  paymentStatus: PaymentStatus;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  couponCode?: string;
  createdAt: string;
  updatedAt: string;
};

export type Coupon = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder: number;
  active: boolean;
  createdAt: string;
};

export type StoreSettings = {
  deliveryFee: number;
  freeDeliveryThreshold: number;
  whatsappNumber: string;
  showAnnouncementBar: boolean;
  announcementBar: string;
  acceptingOrders: boolean;
  bankDetails: string;
  walletDetails: string;
  paymentMethods: PaymentMethodConfig[];
};

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: "cod",
    label: "Cash on Delivery (COD)",
    description: "Pay in cash when your frozen packs arrive at your doorstep.",
    instructions: "",
    enabled: true,
  },
  {
    id: "bank_transfer",
    label: "Bank Transfer",
    description: "Transfer directly to our bank account and share the receipt on WhatsApp.",
    instructions: "Meezan Bank • Account Title: Chefni Foods • IBAN: PK00MEZN0000000000000000",
    enabled: false,
  },
  {
    id: "easypaisa_jazzcash",
    label: "EasyPaisa / JazzCash",
    description: "Pay instantly via mobile wallet and share screenshot on WhatsApp.",
    instructions: "EasyPaisa / JazzCash • 0332-3533083 (Chefni)",
    enabled: false,
  },
];

export type StoreData = {
  products: StoreProduct[];
  orders: Order[];
  coupons: Coupon[];
  settings: StoreSettings;
  nextOrderSeq: number;
};

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; step: number }
> = {
  pending: { label: "Pending", color: "bg-amber-100 text-amber-800 border-amber-200", step: 1 },
  confirmed: { label: "Confirmed", color: "bg-sky/30 text-ink border-sky", step: 2 },
  preparing: { label: "Preparing", color: "bg-blush text-rose border-petal", step: 3 },
  out_for_delivery: { label: "Out for Delivery", color: "bg-indigo-100 text-indigo-800 border-indigo-200", step: 4 },
  delivered: { label: "Delivered", color: "bg-emerald-100 text-emerald-800 border-emerald-200", step: 5 },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-700 border-red-200", step: 0 },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "Cash on Delivery (COD)",
  bank_transfer: "Bank Transfer",
  easypaisa_jazzcash: "EasyPaisa / JazzCash",
};

export function getPaymentMethodLabel(
  methodId: string,
  fallbackLabel?: string,
  methods?: PaymentMethodConfig[],
): string {
  if (fallbackLabel) return fallbackLabel;
  const found = methods?.find((m) => m.id === methodId);
  if (found) return found.label;
  return PAYMENT_METHOD_LABELS[methodId] || methodId;
}

export const KARACHI_AREAS = [
  "DHA (Phase 1–8)",
  "Clifton",
  "PECHS",
  "Bahadurabad",
  "Gulshan-e-Iqbal",
  "Gulistan-e-Johar",
  "North Nazimabad",
  "Nazimabad",
  "Saddar",
  "KDA Scheme 1",
  "Karsaz",
  "Tariq Road",
  "Malir / Cantt",
  "Bahria Town Karachi",
  "Other Karachi Area",
] as const;

export const PRESET_PRODUCT_IMAGES = [
  { label: "Egg Noodles Bowl", url: "/images/products/noodle-bowl.webp" },
  { label: "Beef Burger Patty Stack", url: "/images/products/patty-stack.webp" },
  { label: "Noodle Nest", url: "/images/products/noodle-nest.webp" },
  { label: "Single Grilled Patty", url: "/images/products/patty-top.webp" },
] as const;
