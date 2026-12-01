import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { ProductsManager } from "@/components/admin/products-manager";
import { getAdminSession } from "@/lib/auth";
import { listProducts } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const products = await listProducts({ includeInactive: true });

  return (
    <AdminShell
      email={session.email}
      title="Products & Inventory"
      subtitle="Add new products, upload images, adjust prices, and manage stock."
    >
      <ProductsManager initialProducts={products} />
    </AdminShell>
  );
}
