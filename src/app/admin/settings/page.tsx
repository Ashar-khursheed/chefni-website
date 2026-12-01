import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { SettingsManager } from "@/components/admin/settings-manager";
import { getAdminSession } from "@/lib/auth";
import { getStoreSettings, listCoupons } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const [settings, coupons] = await Promise.all([getStoreSettings(), listCoupons()]);

  return (
    <AdminShell
      email={session.email}
      title="Coupons & Store Settings"
      subtitle="Configure delivery rates, payment instructions, announcement banner, and discount codes."
    >
      <SettingsManager initialSettings={settings} initialCoupons={coupons} />
    </AdminShell>
  );
}
