import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { OrdersManager } from "@/components/admin/orders-manager";
import { getAdminSession } from "@/lib/auth";
import { listOrders } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const orders = await listOrders();

  return (
    <AdminShell
      email={session.email}
      title="Orders Management"
      subtitle="Track incoming orders, update delivery statuses, and mark payments."
    >
      <OrdersManager initialOrders={orders} />
    </AdminShell>
  );
}
