"use client";

import { useState } from "react";

import {
  formatPKR,
  getPaymentMethodLabel,
  ORDER_STATUS_META,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/store-types";
import { cn } from "@/lib/utils";

const ALL_STATUSES: Array<"all" | OrderStatus> = [
  "all",
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export function OrdersManager({ initialOrders }: { initialOrders: Order[] }) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = orders.filter((order) => {
    if (statusFilter !== "all" && order.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      order.orderNumber.toLowerCase().includes(q) ||
      order.customer.name.toLowerCase().includes(q) ||
      order.customer.phone.toLowerCase().includes(q) ||
      order.customer.area.toLowerCase().includes(q)
    );
  });

  async function updateOrderField(
    id: string,
    patch: { status?: OrderStatus; paymentStatus?: PaymentStatus },
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { order?: Order };
      if (res.ok && data.order) {
        setOrders((prev) => prev.map((o) => (o.id === id ? data.order! : o)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(order: Order) {
    if (!window.confirm(`Delete order ${order.orderNumber} permanently?`)) return;
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== order.id));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      {/* Filter tabs + search */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                statusFilter === st
                  ? "bg-rose text-paper"
                  : "bg-paper text-ink-soft hover:bg-blush hover:text-rose",
              )}
            >
              {st === "all" ? `All (${orders.length})` : ORDER_STATUS_META[st].label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, name, phone..."
          className="w-full rounded-full border border-ink/15 bg-paper px-4 py-2 text-sm focus:border-rose focus:outline-none md:w-64"
        />
      </div>

      {/* Orders list */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-[1.75rem] bg-paper p-12 text-center shadow-sm">
          <p className="font-display text-2xl">No orders found</p>
          <p className="mt-2 text-sm text-ink-soft">
            Orders placed from the checkout page will show up here for processing.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            return (
              <div
                key={order.id}
                className="rounded-[1.75rem] bg-paper p-5 shadow-sm md:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-2xl text-ink">{order.orderNumber}</h2>
                      <span className={`rounded-full border px-3 py-0.5 text-xs font-bold ${meta.color}`}>
                        {meta.label}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-3 py-0.5 text-xs font-bold",
                          order.paymentStatus === "paid"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800",
                        )}
                      >
                        {order.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-soft">
                      {new Date(order.createdAt).toLocaleString("en-PK", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      • {getPaymentMethodLabel(order.paymentMethod, order.paymentMethodLabel)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      disabled={busyId === order.id}
                      value={order.status}
                      onChange={(e) =>
                        updateOrderField(order.id, { status: e.target.value as OrderStatus })
                      }
                      aria-label="Update order status"
                      className="rounded-full border border-ink/15 bg-cream px-3.5 py-1.5 text-xs font-semibold text-ink focus:border-rose focus:outline-none"
                    >
                      {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() =>
                        updateOrderField(order.id, {
                          paymentStatus: order.paymentStatus === "paid" ? "unpaid" : "paid",
                        })
                      }
                      className="rounded-full bg-sand px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-blush"
                    >
                      Mark {order.paymentStatus === "paid" ? "Unpaid" : "Paid"}
                    </button>

                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleDelete(order)}
                      className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-6 md:grid-cols-[1.2fr_1fr]">
                  {/* Items */}
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                      Items ({order.items.reduce((s, i) => s + i.quantity, 0)})
                    </p>
                    <ul className="mt-2 space-y-2">
                      {order.items.map((item) => (
                        <li
                          key={item.productId}
                          className="flex items-center justify-between text-sm"
                        >
                          <span>
                            <strong>{item.quantity}×</strong> {item.name}{" "}
                            <span className="text-xs text-ink-soft">({item.weight})</span>
                          </span>
                          <span className="font-semibold">
                            {formatPKR(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 space-y-1 border-t border-ink/10 pt-2 text-xs text-ink-soft">
                      {order.discount > 0 && (
                        <div className="flex justify-between text-emerald-700">
                          <span>Coupon ({order.couponCode})</span>
                          <span>− {formatPKR(order.discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Delivery</span>
                        <span>{order.deliveryFee === 0 ? "FREE" : formatPKR(order.deliveryFee)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-bold text-ink">
                        <span>Grand Total</span>
                        <span className="text-rose">{formatPKR(order.total)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Customer */}
                  <div className="rounded-2xl bg-cream/60 p-4 text-xs">
                    <p className="font-semibold uppercase tracking-wider text-rose">
                      Customer &amp; Delivery
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-ink">{order.customer.name}</p>
                    <p className="mt-0.5 text-ink">{order.customer.phone}</p>
                    {order.customer.email && (
                      <p className="text-ink-soft">{order.customer.email}</p>
                    )}
                    <p className="mt-2 text-ink-soft">
                      {order.customer.address}, <strong>{order.customer.area}</strong>,{" "}
                      {order.customer.city}
                    </p>
                    {order.customer.notes && (
                      <p className="mt-2 rounded-lg bg-paper px-2.5 py-1.5 text-ink">
                        Note: {order.customer.notes}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
