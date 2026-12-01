"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/products", label: "Products", exact: false },
  { href: "/admin/orders", label: "Orders", exact: false },
  { href: "/admin/settings", label: "Coupons & Settings", exact: false },
];

export function AdminShell({
  email,
  title,
  subtitle,
  action,
  children,
}: {
  email: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-cream text-ink lg:grid lg:grid-cols-[260px_1fr]">
      {/* Sidebar */}
      <aside className="flex flex-col border-b border-ink/10 bg-sky/35 px-5 py-6 lg:min-h-dvh lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between lg:block">
          <Link href="/admin" className="inline-flex items-center gap-3">
            <Logo className="h-11" />
            <span className="rounded-full bg-rose px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-widest text-paper">
              Admin
            </span>
          </Link>
        </div>

        <nav className="mt-6 flex flex-wrap gap-1.5 lg:mt-8 lg:flex-col">
          {ADMIN_NAV.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-2xl px-4 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "bg-rose text-paper shadow-sm"
                    : "text-ink/80 hover:bg-paper/70 hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-ink/10 pt-5 lg:mt-auto lg:flex-col lg:items-stretch">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">{email}</p>
            <p className="text-[0.7rem] text-ink-soft">Store Administrator</p>
          </div>
          <div className="flex gap-2 lg:flex-col">
            <Link
              href="/"
              target="_blank"
              className="rounded-full border border-ink/15 bg-paper/70 px-4 py-2 text-center text-xs font-semibold text-ink transition-colors hover:border-rose hover:text-rose"
            >
              View Storefront ↗
            </Link>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="rounded-full bg-ink/10 px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              {loggingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 bg-paper/80 px-6 py-5 backdrop-blur-sm lg:px-10">
          <div>
            <h1 className="font-display text-3xl leading-tight text-ink">{title}</h1>
            {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
          </div>
          {action}
        </header>

        <main className="flex-1 p-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
