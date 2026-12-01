"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  formatPKR,
  getPaymentMethodLabel,
  ORDER_STATUS_META,
  type Order,
  type OrderStatus,
} from "@/lib/store-types";
import { cn } from "@/lib/utils";

const STEPS: OrderStatus[] = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered"];

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get("order") || "");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Order | null>(null);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        orderNumber: orderNumber.trim(),
        phone: phone.trim(),
      });
      const res = await fetch(`/api/orders?${qs.toString()}`);
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || "Order not found.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Could not look up order. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const currentStep = order ? ORDER_STATUS_META[order.status].step : 0;

  return (
    <section className="container-page pb-24 pt-32 md:pb-32 md:pt-40">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <p className="eyebrow">Live Status</p>
          <h1 className="mt-3 text-4xl md:text-6xl">
            Track your <em className="text-rose">order.</em>
          </h1>
          <p className="mt-3 text-ink-soft">
            Enter your Chefni order number and phone number used at checkout.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-8 grid gap-4 rounded-[2rem] bg-paper p-6 shadow-[0_24px_60px_-36px_rgb(61_38_48/0.3)] sm:grid-cols-2 md:p-8"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Order Number *
            </label>
            <input
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. CHF-1001"
              className="w-full rounded-2xl border border-ink/15 bg-cream/60 px-4 py-3 text-sm uppercase focus:border-rose focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Phone Number *
            </label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX-XXXXXXX"
              className="w-full rounded-2xl border border-ink/15 bg-cream/60 px-4 py-3 text-sm focus:border-rose focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Checking status..." : "Track Order"}
            </Button>
          </div>
          {error && (
            <p className="sm:col-span-2 rounded-xl bg-red-50 px-4 py-2.5 text-center text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
        </form>

        {order && (
          <div className="mt-8 rounded-[2rem] bg-paper p-6 shadow-[0_24px_60px_-36px_rgb(61_38_48/0.35)] md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Order</p>
                <h2 className="font-display text-3xl">{order.orderNumber}</h2>
              </div>
              <span
                className={cn(
                  "rounded-full border px-4 py-1.5 text-xs font-bold",
                  ORDER_STATUS_META[order.status].color,
                )}
              >
                {ORDER_STATUS_META[order.status].label}
              </span>
            </div>

            {order.status !== "cancelled" ? (
              <ol className="mt-6 grid grid-cols-5 gap-2 text-center">
                {STEPS.map((st, idx) => {
                  const done = currentStep >= idx + 1;
                  return (
                    <li key={st} className="flex flex-col items-center">
                      <span
                        className={cn(
                          "grid size-8 place-items-center rounded-full text-xs font-bold transition-colors",
                          done ? "bg-rose text-paper" : "bg-sand text-ink-soft",
                        )}
                      >
                        {idx + 1}
                      </span>
                      <span className="mt-2 text-[0.7rem] font-semibold leading-tight text-ink">
                        {ORDER_STATUS_META[st].label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-6 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">
                This order was cancelled. Please contact us if you have any questions.
              </p>
            )}

            <div className="mt-7 border-t border-ink/10 pt-5 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-soft">Customer</span>
                <span className="font-semibold">{order.customer.name}</span>
              </div>
              <div className="mt-1.5 flex justify-between">
                <span className="text-ink-soft">Delivery Area</span>
                <span className="font-semibold">{order.customer.area}</span>
              </div>
              <div className="mt-1.5 flex justify-between">
                <span className="text-ink-soft">Payment</span>
                <span className="font-semibold">
                  {getPaymentMethodLabel(order.paymentMethod, order.paymentMethodLabel)} ({order.paymentStatus})
                </span>
              </div>
              <div className="mt-1.5 flex justify-between text-base font-bold text-ink">
                <span>Total</span>
                <span className="text-rose">{formatPKR(order.total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="container-page py-40 text-center text-ink-soft">Loading...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
