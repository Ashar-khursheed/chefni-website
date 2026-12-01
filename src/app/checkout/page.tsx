"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { useCart } from "@/components/shop/cart-provider";
import { Button, ButtonLink } from "@/components/ui/button";
import { CartIcon, CheckIcon } from "@/components/ui/icons";
import {
  formatPKR,
  KARACHI_AREAS,
  type PaymentMethod,
} from "@/lib/store-types";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-2xl border border-ink/15 bg-cream/60 px-4 py-3 text-sm text-ink placeholder:text-ink-soft/70 focus:border-rose focus:bg-paper focus:outline-none";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, settings, updateQuantity, removeItem, clearCart } = useCart();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [area, setArea] = useState<string>(KARACHI_AREAS[0]);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const enabledPaymentMethods = settings.paymentMethods.filter((m) => m.enabled);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    enabledPaymentMethods[0]?.id ?? "cod",
  );

  useEffect(() => {
    if (
      enabledPaymentMethods.length > 0 &&
      !enabledPaymentMethods.some((m) => m.id === paymentMethod)
    ) {
      setPaymentMethod(enabledPaymentMethods[0].id);
    }
  }, [enabledPaymentMethods, paymentMethod]);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; message: string } | null>(
    null,
  );
  const [couponError, setCouponError] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const discount = appliedCoupon ? Math.min(subtotal, appliedCoupon.discount) : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const freeThreshold = settings.freeDeliveryThreshold || 2000;
  const deliveryFee = items.length === 0 || afterDiscount >= freeThreshold ? 0 : settings.deliveryFee;
  const grandTotal = afterDiscount + deliveryFee;

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), subtotal }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        discount?: number;
        message?: string;
        coupon?: { code: string };
      };
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(data.message || "Invalid coupon code.");
      } else {
        setAppliedCoupon({
          code: data.coupon?.code || couponInput.trim().toUpperCase(),
          discount: data.discount || 0,
          message: data.message || "Discount applied!",
        });
      }
    } catch {
      setCouponError("Could not validate coupon.");
    } finally {
      setCheckingCoupon(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            name,
            phone,
            email,
            area,
            address,
            city: "Karachi",
            notes,
          },
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          paymentMethod,
          couponCode: appliedCoupon?.code,
        }),
      });

      const data = (await res.json()) as { order?: { orderNumber: string }; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || "Could not place your order. Please try again.");
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push(`/order-confirmation/${encodeURIComponent(data.order.orderNumber)}`);
    } catch {
      setError("Network error while placing order. Please try again.");
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <section className="container-page pb-28 pt-36 md:pt-44">
        <div className="mx-auto max-w-lg rounded-[2rem] bg-paper p-10 text-center shadow-[0_24px_60px_-36px_rgb(61_38_48/0.35)]">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-blush text-rose">
            <CartIcon className="size-9" />
          </span>
          <h1 className="mt-6 text-4xl">Your cart is empty</h1>
          <p className="mt-3 text-ink-soft">
            Add Chefni Plain Egg Noodles or Beef Burger Patties to your cart before checking out.
          </p>
          <ButtonLink href="/products" className="mt-7">
            Go to Shop
          </ButtonLink>
        </div>
      </section>
    );
  }

  return (
    <section className="container-page pb-24 pt-32 md:pb-32 md:pt-40">
      <div className="mb-10">
        <p className="eyebrow">Checkout</p>
        <h1 className="mt-3 text-4xl md:text-6xl">
          Complete your <em className="text-rose">order.</em>
        </h1>
      </div>

      {!settings.acceptingOrders && (
        <div className="mb-8 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-900">
          Online ordering is currently paused. Please call us directly to place an order.
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid items-start gap-8 lg:grid-cols-[1.25fr_0.95fr]">
        {/* Left: Customer & Payment */}
        <div className="space-y-6">
          <div className="rounded-[2rem] bg-paper p-6 shadow-[0_24px_60px_-36px_rgb(61_38_48/0.3)] md:p-8">
            <h2 className="font-display text-2xl">1. Delivery details</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Full Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Phone / WhatsApp *
                </label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Karachi Area *
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className={inputClass}
                >
                  {KARACHI_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Complete Street Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat #, Street, Block / Phase, Nearest landmark"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Delivery Instructions (optional)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Call before arriving, ring gate bell"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] bg-paper p-6 shadow-[0_24px_60px_-36px_rgb(61_38_48/0.3)] md:p-8">
            <h2 className="font-display text-2xl">2. Payment method</h2>
            {enabledPaymentMethods.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
                No payment methods are currently enabled. Please contact us to complete your order.
              </p>
            ) : (
              <div className="mt-5 grid gap-3">
                {enabledPaymentMethods.map((method) => {
                  const selected = paymentMethod === method.id;
                  return (
                    <label
                      key={method.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-colors",
                        selected
                          ? "border-rose bg-blush/40"
                          : "border-ink/15 bg-cream/40 hover:border-petal",
                      )}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.id}
                        checked={selected}
                        onChange={() => setPaymentMethod(method.id)}
                        className="mt-1 accent-rose"
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-ink">{method.label}</p>
                        {method.description && (
                          <p className="mt-0.5 text-xs text-ink-soft">{method.description}</p>
                        )}
                        {selected && method.instructions && (
                          <p className="mt-2 rounded-xl bg-paper px-3 py-2 text-xs font-medium text-ink">
                            {method.instructions}
                          </p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="rounded-[2rem] bg-paper p-6 shadow-[0_24px_60px_-36px_rgb(61_38_48/0.35)] lg:sticky lg:top-24 md:p-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Order Summary</h2>
            <Link href="/products" className="text-xs font-semibold text-rose hover:underline">
              + Add more
            </Link>
          </div>

          <ul className="mt-5 divide-y divide-ink/10">
            {items.map((item) => (
              <li key={item.productId} className="flex items-center gap-3.5 py-3.5">
                <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-blush/70 p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{item.name}</p>
                  <p className="text-xs text-ink-soft">
                    {formatPKR(item.price)} × {item.quantity}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="rounded-md bg-sand px-1.5 text-xs font-bold hover:bg-blush"
                    >
                      −
                    </button>
                    <span className="text-xs font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="rounded-md bg-sand px-1.5 text-xs font-bold hover:bg-blush"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="ml-2 text-[0.7rem] text-ink-soft hover:text-rose"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <p className="font-semibold text-ink">{formatPKR(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>

          {/* Coupon code */}
          <div className="mt-5 border-t border-ink/10 pt-5">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Discount Code
            </label>
            <div className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Try CHEFNI10"
                className="flex-1 rounded-full border border-ink/15 bg-cream/60 px-4 py-2.5 text-sm uppercase focus:border-rose focus:outline-none"
              />
              <button
                type="button"
                disabled={checkingCoupon || !couponInput.trim()}
                onClick={handleApplyCoupon}
                className="rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-paper transition-colors hover:bg-rose disabled:opacity-50"
              >
                {checkingCoupon ? "..." : "Apply"}
              </button>
            </div>
            {appliedCoupon && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckIcon className="size-3.5" />
                {appliedCoupon.code}: {appliedCoupon.message}
              </p>
            )}
            {couponError && <p className="mt-2 text-xs font-medium text-red-600">{couponError}</p>}
          </div>

          {/* Totals */}
          <div className="mt-5 space-y-2 border-t border-ink/10 pt-5 text-sm">
            <div className="flex justify-between text-ink-soft">
              <span>Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between font-medium text-emerald-700">
                <span>Discount ({appliedCoupon?.code})</span>
                <span>− {formatPKR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-soft">
              <span>Delivery ({area})</span>
              <span>{deliveryFee === 0 ? "FREE" : formatPKR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between border-t border-ink/10 pt-3 text-lg font-bold text-ink">
              <span>Grand Total</span>
              <span className="text-rose">{formatPKR(grandTotal)}</span>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting || !settings.acceptingOrders || enabledPaymentMethods.length === 0}
            className="mt-6 w-full py-4"
          >
            {submitting ? "Placing Order..." : `Place Order • ${formatPKR(grandTotal)}`}
          </Button>
        </aside>
      </form>
    </section>
  );
}
