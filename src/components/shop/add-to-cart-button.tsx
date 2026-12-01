"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useCart } from "@/components/shop/cart-provider";
import { CartIcon } from "@/components/ui/icons";
import type { StoreProduct } from "@/lib/store-types";
import { cn } from "@/lib/utils";

export function QuickAddButton({
  product,
  className,
}: {
  product: StoreProduct;
  className?: string;
}) {
  const { addItem } = useCart();
  const outOfStock = product.stock <= 0;

  return (
    <button
      type="button"
      disabled={outOfStock}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        addItem(product, 1, { openDrawer: true });
      }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-rose px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-maroon disabled:cursor-not-allowed disabled:bg-ink/25",
        className,
      )}
    >
      <CartIcon className="size-3.5" />
      {outOfStock ? "Out of stock" : "Add to Cart"}
    </button>
  );
}

export function ProductPurchaseControls({ product }: { product: StoreProduct }) {
  const { addItem } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const outOfStock = product.stock <= 0;

  const handleBuyNow = () => {
    addItem(product, qty, { openDrawer: false });
    router.push("/checkout");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-full border border-ink/15 bg-paper px-1 py-1">
          <button
            type="button"
            disabled={outOfStock || qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="grid size-9 place-items-center rounded-full text-base font-bold text-ink transition-colors hover:bg-sand disabled:opacity-40"
          >
            −
          </button>
          <span className="min-w-10 text-center text-base font-semibold">{qty}</span>
          <button
            type="button"
            disabled={outOfStock || qty >= product.stock}
            onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
            aria-label="Increase quantity"
            className="grid size-9 place-items-center rounded-full text-base font-bold text-ink transition-colors hover:bg-sand disabled:opacity-40"
          >
            +
          </button>
        </div>

        <button
          type="button"
          disabled={outOfStock}
          onClick={() => addItem(product, qty, { openDrawer: true })}
          className="inline-flex flex-1 items-center justify-center gap-2.5 rounded-full bg-rose px-6 py-3.5 text-[0.95rem] font-semibold text-paper transition-colors hover:bg-maroon disabled:cursor-not-allowed disabled:bg-ink/25 sm:flex-none"
        >
          <CartIcon className="size-4" />
          {outOfStock ? "Out of Stock" : "Add to Cart"}
        </button>

        {!outOfStock && (
          <button
            type="button"
            onClick={handleBuyNow}
            className="inline-flex items-center justify-center rounded-full border border-ink/20 px-6 py-3.5 text-[0.95rem] font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
          >
            Buy Now
          </button>
        )}
      </div>

      <p className="text-xs font-medium text-ink-soft">
        {outOfStock ? (
          <span className="text-red-600">Currently out of stock. Check back soon!</span>
        ) : product.stock <= 10 ? (
          <span className="text-rose">Only {product.stock} packs left in stock — order soon!</span>
        ) : (
          <span className="text-emerald-700">✓ In stock ({product.stock} packs available) • Fast Karachi delivery</span>
        )}
      </p>
    </div>
  );
}
