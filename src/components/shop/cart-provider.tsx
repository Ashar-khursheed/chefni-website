"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { DEFAULT_PAYMENT_METHODS, type StoreProduct, type StoreSettings } from "@/lib/store-types";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  weight: string;
  imageUrl: string;
  quantity: number;
  maxStock: number;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isOpen: boolean;
  toast: string | null;
  settings: StoreSettings;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: StoreProduct, quantity?: number, options?: { openDrawer?: boolean }) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "chefni_cart_v1";

const DEFAULT_SETTINGS: StoreSettings = {
  deliveryFee: 200,
  freeDeliveryThreshold: 2000,
  whatsappNumber: "+923323533083",
  showAnnouncementBar: true,
  announcementBar: "",
  acceptingOrders: true,
  bankDetails: "",
  walletDetails: "",
  paymentMethods: DEFAULT_PAYMENT_METHODS,
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);

  // Hydrate cart from localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore storage error
    }
    setHydrated(true);
  }, []);

  // Persist cart
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  // Fetch live store settings (delivery fee, free delivery threshold, etc.)
  useEffect(() => {
    let active = true;
    fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { settings?: StoreSettings } | null) => {
        if (active && data?.settings) setSettings(data.settings);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Auto-hide toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product: StoreProduct, quantity = 1, options?: { openDrawer?: boolean }) => {
      if (product.stock <= 0) {
        setToast(`${product.name} is currently out of stock.`);
        return;
      }
      setItems((prev) => {
        const existing = prev.find((item) => item.productId === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: nextQty, price: product.price, maxStock: product.stock }
              : item,
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            weight: product.weight,
            imageUrl: product.imageUrl,
            quantity: Math.min(product.stock, Math.max(1, quantity)),
            maxStock: product.stock,
          },
        ];
      });
      setToast(`Added ${product.name} to cart`);
      if (options?.openDrawer) setIsOpen(true);
    },
    [],
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((item) => item.productId !== productId);
      return prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(item.maxStock || 99, quantity) }
          : item,
      );
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      isOpen,
      toast,
      settings,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, itemCount, subtotal, isOpen, toast, settings, openCart, closeCart, addItem, updateQuantity, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
