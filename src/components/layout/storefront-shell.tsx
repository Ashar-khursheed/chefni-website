"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { CartDrawer } from "@/components/shop/cart-drawer";

export function StorefrontShell({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      {header}
      <main id="main" className="flex-1">
        {children}
      </main>
      {footer}
      <CartDrawer />
    </>
  );
}
