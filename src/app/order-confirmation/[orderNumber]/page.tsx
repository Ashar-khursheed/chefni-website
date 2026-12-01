import Link from "next/link";
import { notFound } from "next/navigation";

import { ButtonLink } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";
import { getOrderByNumber, getStoreSettings } from "@/lib/store";
import {
  formatPKR,
  getPaymentMethodLabel,
  ORDER_STATUS_META,
} from "@/lib/store-types";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ orderNumber: string }> };

export default async function OrderConfirmationPage({ params }: PageProps) {
  const { orderNumber } = await params;
  const [order, settings] = await Promise.all([
    getOrderByNumber(decodeURIComponent(orderNumber)),
    getStoreSettings(),
  ]);

  if (!order) notFound();

  const statusMeta = ORDER_STATUS_META[order.status];
  const paymentConfig = settings.paymentMethods.find((m) => m.id === order.paymentMethod);
  const paymentLabel = getPaymentMethodLabel(
    order.paymentMethod,
    order.paymentMethodLabel,
    settings.paymentMethods,
  );
  const paymentInstructions = paymentConfig?.instructions || "";
  const whatsappText = encodeURIComponent(
    `Assalam-o-Alaikum Chefni! I just placed order ${order.orderNumber} for ${formatPKR(order.total)} (${order.customer.name}, ${order.customer.area}).`,
  );
  const whatsappClean = settings.whatsappNumber.replace(/[^\d]/g, "");

  return (
    <section className="container-page pb-24 pt-32 md:pb-32 md:pt-40">
      <div className="mx-auto max-w-3xl rounded-[2.25rem] bg-paper p-7 shadow-[0_30px_80px_-40px_rgb(61_38_48/0.35)] md:p-12">
        <div className="text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckIcon className="size-8" />
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-rose">
            Order Confirmed
          </p>
          <h1 className="mt-2 text-4xl md:text-5xl">Thank you, {order.customer.name}!</h1>
          <p className="mt-3 text-ink-soft">
            Your order <strong className="text-ink">{order.orderNumber}</strong> has been received and our
            kitchen team in Karachi will prepare it shortly.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold">
            <span className={`rounded-full border px-3 py-0.5 ${statusMeta.color}`}>
              {statusMeta.label}
            </span>
            <span className="text-ink-soft">• {paymentLabel}</span>
          </div>
        </div>

        {/* Payment instructions (if configured for this method) */}
        {paymentInstructions && (
          <div className="mt-8 rounded-2xl border border-petal/60 bg-sand/70 p-5 text-sm">
            <p className="font-bold text-ink">Payment Instructions</p>
            <p className="mt-1 text-ink-soft">{paymentInstructions}</p>
            <p className="mt-2 text-xs text-rose">
              Please share your payment screenshot on WhatsApp with order number{" "}
              <strong>{order.orderNumber}</strong>.
            </p>
          </div>
        )}

        {/* Order items */}
        <div className="mt-8 border-t border-ink/10 pt-6">
          <h2 className="font-display text-2xl">Items ordered</h2>
          <ul className="mt-4 divide-y divide-ink/10">
            {order.items.map((item) => (
              <li key={item.productId} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <div className="grid size-12 place-items-center rounded-xl bg-blush/70 p-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.name} className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink">{item.name}</p>
                    <p className="text-xs text-ink-soft">
                      {item.weight} • Qty {item.quantity} × {formatPKR(item.price)}
                    </p>
                  </div>
                </div>
                <p className="font-semibold text-ink">{formatPKR(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-1.5 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between text-ink-soft">
              <span>Subtotal</span>
              <span>{formatPKR(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                <span>− {formatPKR(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-soft">
              <span>Delivery</span>
              <span>{order.deliveryFee === 0 ? "FREE" : formatPKR(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between border-t border-ink/10 pt-2 text-lg font-bold text-ink">
              <span>Total</span>
              <span className="text-rose">{formatPKR(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Delivery address */}
        <div className="mt-8 rounded-2xl bg-cream/70 p-5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose">Delivering to</p>
          <p className="mt-1 font-semibold text-ink">
            {order.customer.name} • {order.customer.phone}
          </p>
          <p className="mt-0.5 text-ink-soft">
            {order.customer.address}, {order.customer.area}, {order.customer.city}
          </p>
          {order.customer.notes && (
            <p className="mt-1 text-xs text-ink-soft">Note: {order.customer.notes}</p>
          )}
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {whatsappClean && (
            <a
              href={`https://wa.me/${whatsappClean}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Confirm on WhatsApp
            </a>
          )}
          <ButtonLink href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`} variant="outline">
            Track Order
          </ButtonLink>
          <Link href="/products" className="px-4 py-2 text-sm font-semibold text-rose hover:underline">
            Continue Shopping
          </Link>
        </div>
      </div>
    </section>
  );
}
