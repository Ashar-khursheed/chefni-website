"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { formatPKR, type Coupon, type StoreSettings } from "@/lib/store-types";

const inputClass =
  "w-full rounded-xl border border-ink/15 bg-cream/60 px-3.5 py-2.5 text-sm text-ink focus:border-rose focus:bg-paper focus:outline-none";

export function SettingsManager({
  initialSettings,
  initialCoupons,
}: {
  initialSettings: StoreSettings;
  initialCoupons: Coupon[];
}) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const [coupons, setCoupons] = useState<Coupon[]>(initialCoupons);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("10");
  const [minOrder, setMinOrder] = useState("500");
  const [couponError, setCouponError] = useState("");

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as { settings?: StoreSettings };
      if (res.ok && data.settings) {
        setSettings(data.settings);
        setSettingsSaved(true);
      }
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleCreateCoupon(e: FormEvent) {
    e.preventDefault();
    setCouponError("");
    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        type,
        value: Number(value) || 0,
        minOrder: Number(minOrder) || 0,
      }),
    });
    const data = (await res.json()) as { coupon?: Coupon; error?: string };
    if (!res.ok || !data.coupon) {
      setCouponError(data.error || "Could not create coupon.");
      return;
    }
    setCoupons((prev) => [data.coupon!, ...prev]);
    setCode("");
  }

  async function handleToggleCoupon(id: string) {
    const res = await fetch("/api/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = (await res.json()) as { coupon?: Coupon };
    if (res.ok && data.coupon) {
      setCoupons((prev) => prev.map((c) => (c.id === id ? data.coupon! : c)));
    }
  }

  async function handleDeleteCoupon(id: string) {
    const res = await fetch(`/api/coupons?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setCoupons((prev) => prev.filter((c) => c.id !== id));
    }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-2">
      {/* Store Settings */}
      <form onSubmit={handleSaveSettings} className="rounded-[1.75rem] bg-paper p-6 shadow-sm md:p-7">
        <h2 className="font-display text-2xl">Store &amp; Delivery Settings</h2>
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                Delivery Fee (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={settings.deliveryFee}
                onChange={(e) => setSettings({ ...settings, deliveryFee: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                Free Delivery Threshold (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={settings.freeDeliveryThreshold}
                onChange={(e) =>
                  setSettings({ ...settings, freeDeliveryThreshold: Number(e.target.value) })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
              WhatsApp Order Number
            </label>
            <input
              value={settings.whatsappNumber}
              onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
              Top Announcement Banner (leave blank to hide)
            </label>
            <input
              value={settings.announcementBar}
              onChange={(e) => setSettings({ ...settings, announcementBar: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
              Bank Transfer Instructions
            </label>
            <input
              value={settings.bankDetails}
              onChange={(e) => setSettings({ ...settings, bankDetails: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
              EasyPaisa / JazzCash Instructions
            </label>
            <input
              value={settings.walletDetails}
              onChange={(e) => setSettings({ ...settings, walletDetails: e.target.value })}
              className={inputClass}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-semibold">
            <input
              type="checkbox"
              checked={settings.acceptingOrders}
              onChange={(e) => setSettings({ ...settings, acceptingOrders: e.target.checked })}
              className="size-4 accent-rose"
            />
            Store is currently accepting online orders
          </label>

          <div className="flex items-center gap-4 pt-2">
            <Button type="submit" disabled={savingSettings}>
              {savingSettings ? "Saving..." : "Save Settings"}
            </Button>
            {settingsSaved && (
              <span className="text-xs font-semibold text-emerald-700">✓ Settings updated!</span>
            )}
          </div>
        </div>
      </form>

      {/* Coupons */}
      <div className="rounded-[1.75rem] bg-paper p-6 shadow-sm md:p-7">
        <h2 className="font-display text-2xl">Discount Coupons</h2>

        <form onSubmit={handleCreateCoupon} className="mt-5 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
              Coupon Code
            </label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. WELCOME15"
              className={`${inputClass} uppercase`}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "percent" | "fixed")}
              className={inputClass}
            >
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed Amount (PKR)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
              Discount Value
            </label>
            <input
              required
              type="number"
              min={1}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
              Min Order (PKR)
            </label>
            <input
              type="number"
              min={0}
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" className="w-full">
              + Create Coupon
            </Button>
          </div>
          {couponError && (
            <p className="sm:col-span-2 text-xs font-semibold text-red-600">{couponError}</p>
          )}
        </form>

        <ul className="mt-6 space-y-3">
          {coupons.map((coupon) => (
            <li
              key={coupon.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-cream/50 p-4"
            >
              <div>
                <p className="font-mono text-base font-bold text-rose">{coupon.code}</p>
                <p className="text-xs text-ink-soft">
                  {coupon.type === "percent" ? `${coupon.value}% off` : `${formatPKR(coupon.value)} off`} • Min order{" "}
                  {formatPKR(coupon.minOrder)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(coupon.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    coupon.active
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-ink/10 text-ink-soft"
                  }`}
                >
                  {coupon.active ? "Active" : "Paused"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCoupon(coupon.id)}
                  className="rounded-full border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
