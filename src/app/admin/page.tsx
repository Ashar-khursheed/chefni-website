import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminSession } from "@/lib/auth";
import { getDbStatus } from "@/lib/db";
import { readStore } from "@/lib/store";
import { formatPKR, ORDER_STATUS_META } from "@/lib/store-types";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const [store, dbStatus] = await Promise.all([readStore(), getDbStatus()]);
  const activeOrders = store.orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = store.orders.filter((o) => o.status === "pending").length;
  const activeProducts = store.products.filter((p) => p.active).length;
  const lowStockProducts = store.products.filter((p) => p.stock <= 10);

  const recentOrders = store.orders.slice(0, 6);

  return (
    <AdminShell
      email={session.email}
      title="Dashboard Overview"
      subtitle="Live summary of Chefni sales, orders, and inventory."
      action={
        <Link
          href="/admin/products"
          className="rounded-full bg-rose px-5 py-2.5 text-xs font-semibold text-paper transition-colors hover:bg-maroon"
        >
          + Add Product
        </Link>
      }
    >
      {/* Database Status Banner */}
      <div
        className={`mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold ${
          dbStatus.connected
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : "border-amber-200 bg-amber-50 text-amber-900"
        }`}
      >
        <span>
          {dbStatus.connected
            ? `✓ Connected to MySQL (${dbStatus.database} @ ${dbStatus.host})`
            : `⚠ MySQL offline (${dbStatus.host}) — running on local JSON fallback until MySQL is started`}
        </span>
        {!dbStatus.connected && dbStatus.error && (
          <span className="font-mono text-[0.7rem] opacity-80">{dbStatus.error}</span>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.75rem] bg-paper p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Total Revenue</p>
          <p className="mt-2 font-display text-3xl text-rose">{formatPKR(totalRevenue)}</p>
          <p className="mt-1 text-xs text-ink-soft">From {activeOrders.length} active orders</p>
        </div>
        <div className="rounded-[1.75rem] bg-paper p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Total Orders</p>
          <p className="mt-2 font-display text-3xl text-ink">{store.orders.length}</p>
          <p className="mt-1 text-xs text-amber-700">{pendingOrders} pending confirmation</p>
        </div>
        <div className="rounded-[1.75rem] bg-paper p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Active Products</p>
          <p className="mt-2 font-display text-3xl text-ink">{activeProducts}</p>
          <p className="mt-1 text-xs text-ink-soft">{store.products.length} total in catalog</p>
        </div>
        <div className="rounded-[1.75rem] bg-paper p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Low Stock Alerts</p>
          <p className="mt-2 font-display text-3xl text-ink">{lowStockProducts.length}</p>
          <p className="mt-1 text-xs text-ink-soft">Products with ≤ 10 packs left</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* Recent Orders */}
        <section className="rounded-[1.75rem] bg-paper p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-rose hover:underline">
              Manage all →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="mt-6 rounded-2xl bg-cream/70 p-8 text-center text-sm text-ink-soft">
              No orders yet. Orders placed from the storefront will appear here in real time.
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-ink/10 text-xs uppercase tracking-wider text-ink-soft">
                    <th className="pb-3 font-semibold">Order</th>
                    <th className="pb-3 font-semibold">Customer</th>
                    <th className="pb-3 font-semibold">Total</th>
                    <th className="pb-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {recentOrders.map((order) => {
                    const meta = ORDER_STATUS_META[order.status];
                    return (
                      <tr key={order.id}>
                        <td className="py-3.5 font-semibold text-ink">{order.orderNumber}</td>
                        <td className="py-3.5">
                          <p className="font-medium text-ink">{order.customer.name}</p>
                          <p className="text-xs text-ink-soft">{order.customer.area}</p>
                        </td>
                        <td className="py-3.5 font-semibold text-rose">{formatPKR(order.total)}</td>
                        <td className="py-3.5">
                          <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.color}`}>
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Catalog & Inventory */}
        <section className="rounded-[1.75rem] bg-paper p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Inventory</h2>
            <Link href="/admin/products" className="text-xs font-semibold text-rose hover:underline">
              Edit products →
            </Link>
          </div>
          <ul className="mt-5 space-y-3">
            {store.products.map((product) => (
              <li
                key={product.id}
                className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-cream/50 p-3"
              >
                <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-blush/70 p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{product.name}</p>
                  <p className="text-xs text-ink-soft">
                    {formatPKR(product.price)} • {product.weight}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    product.stock <= 10
                      ? "bg-red-100 text-red-700"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {product.stock} left
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
