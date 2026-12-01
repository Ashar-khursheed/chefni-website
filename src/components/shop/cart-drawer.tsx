"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";

import { useCart } from "@/components/shop/cart-provider";
import { ButtonLink } from "@/components/ui/button";
import { CartIcon, CheckIcon, CloseIcon } from "@/components/ui/icons";
import { formatPKR } from "@/lib/store-types";

const EASE = [0.16, 1, 0.3, 1] as const;

export function CartDrawer() {
  const { items, itemCount, subtotal, isOpen, toast, settings, closeCart, updateQuantity, removeItem } =
    useCart();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  const freeThreshold = settings.freeDeliveryThreshold || 2000;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeThreshold) * 100));
  const deliveryFee = subtotal >= freeThreshold || subtotal === 0 ? 0 : settings.deliveryFee;

  return (
    <>
      {/* Add-to-cart toast */}
      <AnimatePresence>
        {toast && !isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper shadow-xl"
          >
            <span className="grid size-6 place-items-center rounded-full bg-rose text-paper">
              <CheckIcon className="size-3.5" />
            </span>
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-over drawer */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[70] flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeCart}
              className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Shopping cart"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.4, ease: EASE }}
              className="relative z-10 flex h-full w-full max-w-md flex-col bg-paper text-ink shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
                <div className="flex items-center gap-2.5">
                  <CartIcon className="size-5 text-rose" />
                  <h2 className="font-display text-2xl">
                    Your Cart <span className="text-base text-ink-soft">({itemCount})</span>
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeCart}
                  aria-label="Close cart"
                  className="grid size-10 place-items-center rounded-full bg-sand text-ink transition-colors hover:bg-blush hover:text-rose"
                >
                  <CloseIcon className="size-5" />
                </button>
              </div>

              {/* Free delivery bar */}
              {items.length > 0 && (
                <div className="border-b border-ink/10 bg-sand/60 px-6 py-3">
                  <p className="text-xs font-medium text-ink">
                    {remainingForFree === 0 ? (
                      <span className="text-rose">🎉 You unlocked FREE delivery across Karachi!</span>
                    ) : (
                      <>
                        Add <strong className="text-rose">{formatPKR(remainingForFree)}</strong> more for{" "}
                        <strong>FREE delivery</strong>
                      </>
                    )}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                    <div
                      className="h-full rounded-full bg-rose transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Items */}
              <div className="flex-1 overflow-y-auto px-6 py-5">
                {items.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <span className="grid size-20 place-items-center rounded-full bg-blush text-rose">
                      <CartIcon className="size-9" />
                    </span>
                    <p className="mt-5 font-display text-2xl">Your cart is empty</p>
                    <p className="mt-2 max-w-xs text-sm text-ink-soft">
                      Explore Chefni&rsquo;s frozen noodles, juicy beef patties, and more.
                    </p>
                    <ButtonLink href="/products" onClick={closeCart} className="mt-6">
                      Browse Shop
                    </ButtonLink>
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {items.map((item) => (
                      <li
                        key={item.productId}
                        className="flex gap-4 rounded-2xl border border-ink/10 bg-cream/60 p-3.5"
                      >
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeCart}
                          className="grid size-20 shrink-0 place-items-center rounded-xl bg-blush/70 p-2"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-contain"
                          />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link
                                href={`/products/${item.slug}`}
                                onClick={closeCart}
                                className="font-display text-lg leading-tight hover:text-rose"
                              >
                                {item.name}
                              </Link>
                              <p className="text-xs text-ink-soft">{item.weight}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.productId)}
                              aria-label={`Remove ${item.name}`}
                              className="text-xs text-ink-soft transition-colors hover:text-rose"
                            >
                              Remove
                            </button>
                          </div>

                          <div className="mt-auto flex items-center justify-between pt-3">
                            <div className="inline-flex items-center rounded-full border border-ink/15 bg-paper">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="grid size-7 place-items-center text-sm font-bold text-ink hover:text-rose"
                              >
                                −
                              </button>
                              <span className="min-w-7 text-center text-sm font-semibold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className="grid size-7 place-items-center text-sm font-bold text-ink hover:text-rose"
                              >
                                +
                              </button>
                            </div>
                            <p className="font-semibold text-ink">
                              {formatPKR(item.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Footer */}
              {items.length > 0 && (
                <div className="border-t border-ink/10 bg-cream/60 px-6 py-5">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-ink-soft">
                      <span>Subtotal</span>
                      <span>{formatPKR(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-ink-soft">
                      <span>Estimated delivery</span>
                      <span>{deliveryFee === 0 ? "FREE" : formatPKR(deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-bold text-ink">
                      <span>Total</span>
                      <span>{formatPKR(subtotal + deliveryFee)}</span>
                    </div>
                  </div>
                  <ButtonLink href="/checkout" onClick={closeCart} className="mt-4 w-full">
                    Proceed to Checkout
                  </ButtonLink>
                  <button
                    type="button"
                    onClick={closeCart}
                    className="mt-2.5 w-full text-center text-xs font-semibold text-ink-soft hover:text-rose"
                  >
                    Continue shopping
                  </button>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
