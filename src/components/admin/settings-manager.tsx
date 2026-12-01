"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  formatPKR,
  type Coupon,
  type PaymentMethodConfig,
  type StoreSettings,
} from "@/lib/store-types";
import { cn } from "@/lib/utils";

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

  // Payment method editor state
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [newMethodLabel, setNewMethodLabel] = useState("");
  const [newMethodDesc, setNewMethodDesc] = useState("");
  const [newMethodInst, setNewMethodInst] = useState("");
  const [showAddMethod, setShowAddMethod] = useState(false);
  const [paymentSavedMsg, setPaymentSavedMsg] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);

  // Coupons state
  const [coupons, setCoupons] = useState<Coupon[]>(initialCoupons);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("10");
  const [minOrder, setMinOrder] = useState("500");
  const [couponError, setCouponError] = useState("");

  async function persistPaymentMethods(nextMethods: PaymentMethodConfig[], msg: string) {
    setSavingPayment(true);
    setPaymentSavedMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethods: nextMethods }),
      });
      const data = (await res.json()) as { settings?: StoreSettings };
      if (res.ok && data.settings) {
        setSettings(data.settings);
        setPaymentSavedMsg(msg);
        setTimeout(() => setPaymentSavedMsg(""), 2500);
      }
    } finally {
      setSavingPayment(false);
    }
  }

  async function handleTogglePaymentMethod(id: string) {
    const next = settings.paymentMethods.map((m) =>
      m.id === id ? { ...m, enabled: !m.enabled } : m,
    );
    await persistPaymentMethods(next, "Payment status updated!");
  }

  function handleLocalMethodChange(
    id: string,
    field: "label" | "description" | "instructions",
    val: string,
  ) {
    setSettings((prev) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.map((m) =>
        m.id === id ? { ...m, [field]: val } : m,
      ),
    }));
  }

  async function handleSaveEditedMethod() {
    await persistPaymentMethods(settings.paymentMethods, "Payment option saved!");
    setEditingMethodId(null);
  }

  async function handleAddPaymentMethod(e: FormEvent) {
    e.preventDefault();
    if (!newMethodLabel.trim()) return;
    const id =
      newMethodLabel
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || `pay_${Date.now()}`;

    const uniqueId = settings.paymentMethods.some((m) => m.id === id)
      ? `${id}_${Date.now().toString().slice(-3)}`
      : id;

    const next: PaymentMethodConfig[] = [
      ...settings.paymentMethods,
      {
        id: uniqueId,
        label: newMethodLabel.trim(),
        description: newMethodDesc.trim(),
        instructions: newMethodInst.trim(),
        enabled: true,
      },
    ];
    await persistPaymentMethods(next, "New payment option added!");
    setNewMethodLabel("");
    setNewMethodDesc("");
    setNewMethodInst("");
    setShowAddMethod(false);
  }

  async function handleDeletePaymentMethod(id: string, label: string) {
    if (!window.confirm(`Delete payment option "${label}"?`)) return;
    const next = settings.paymentMethods.filter((m) => m.id !== id);
    await persistPaymentMethods(next, "Payment option deleted.");
  }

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

  const enabledCount = settings.paymentMethods.filter((m) => m.enabled).length;

  return (
    <div className="space-y-8">
      {/* Payment Options Management */}
      <section className="rounded-[1.75rem] bg-paper p-6 shadow-sm md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl">Payment Options</h2>
            <p className="mt-0.5 text-xs text-ink-soft">
              Enable, disable, edit, or add payment methods shown at checkout ({enabledCount} active).
            </p>
          </div>
          <div className="flex items-center gap-3">
            {paymentSavedMsg && (
              <span className="text-xs font-semibold text-emerald-700">✓ {paymentSavedMsg}</span>
            )}
            <button
              type="button"
              onClick={() => setShowAddMethod((v) => !v)}
              className="rounded-full bg-rose px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-maroon"
            >
              {showAddMethod ? "Cancel" : "+ Add Payment Option"}
            </button>
          </div>
        </div>

        {/* Add new payment method form */}
        {showAddMethod && (
          <form
            onSubmit={handleAddPaymentMethod}
            className="mt-5 grid gap-3 rounded-2xl border border-petal/60 bg-sand/50 p-4 sm:grid-cols-2"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                Method Name *
              </label>
              <input
                required
                value={newMethodLabel}
                onChange={(e) => setNewMethodLabel(e.target.value)}
                placeholder="e.g. SadaPay / NayaPay / Raast"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                Short Checkout Description
              </label>
              <input
                value={newMethodDesc}
                onChange={(e) => setNewMethodDesc(e.target.value)}
                placeholder="e.g. Pay via SadaPay and send screenshot"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                Account Details / Payment Instructions (optional)
              </label>
              <input
                value={newMethodInst}
                onChange={(e) => setNewMethodInst(e.target.value)}
                placeholder="e.g. SadaPay • 0332-3533083 (Chefni)"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" disabled={savingPayment}>
                {savingPayment ? "Adding..." : "Save New Payment Option"}
              </Button>
            </div>
          </form>
        )}

        {/* List of payment methods */}
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {settings.paymentMethods.map((method) => {
            const isEditing = editingMethodId === method.id;
            return (
              <div
                key={method.id}
                className={cn(
                  "flex flex-col rounded-2xl border p-4 transition-colors",
                  method.enabled
                    ? "border-rose/35 bg-blush/25"
                    : "border-ink/10 bg-cream/50 opacity-85",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{method.label}</p>
                    <p className="mt-0.5 text-[0.7rem] font-mono text-ink-soft">{method.id}</p>
                  </div>
                  <button
                    type="button"
                    disabled={savingPayment}
                    onClick={() => handleTogglePaymentMethod(method.id)}
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors",
                      method.enabled
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "bg-ink/15 text-ink-soft hover:bg-ink/25",
                    )}
                  >
                    {method.enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>

                {isEditing ? (
                  <div className="mt-4 space-y-2.5">
                    <div>
                      <label className="mb-1 block text-[0.68rem] font-semibold uppercase text-ink-soft">
                        Label
                      </label>
                      <input
                        value={method.label}
                        onChange={(e) => handleLocalMethodChange(method.id, "label", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[0.68rem] font-semibold uppercase text-ink-soft">
                        Checkout Description
                      </label>
                      <input
                        value={method.description}
                        onChange={(e) =>
                          handleLocalMethodChange(method.id, "description", e.target.value)
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[0.68rem] font-semibold uppercase text-ink-soft">
                        Account / Payment Instructions
                      </label>
                      <textarea
                        rows={2}
                        value={method.instructions}
                        onChange={(e) =>
                          handleLocalMethodChange(method.id, "instructions", e.target.value)
                        }
                        placeholder="IBAN, account title, or mobile wallet number"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        disabled={savingPayment}
                        onClick={handleSaveEditedMethod}
                        className="flex-1 rounded-full bg-rose px-3 py-1.5 text-xs font-semibold text-paper hover:bg-maroon"
                      >
                        {savingPayment ? "Saving..." : "Update"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMethodId(null)}
                        className="rounded-full border border-ink/15 px-3 py-1.5 text-xs font-semibold text-ink-soft"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                      {method.description || "No description set."}
                    </p>
                    {method.instructions && (
                      <p className="mt-2 rounded-xl bg-paper/80 px-3 py-2 text-[0.72rem] text-ink">
                        <strong className="text-rose">Details:</strong> {method.instructions}
                      </p>
                    )}
                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <button
                        type="button"
                        onClick={() => setEditingMethodId(method.id)}
                        className="flex-1 rounded-full bg-sand px-3 py-1.5 text-xs font-semibold text-ink hover:bg-blush hover:text-rose"
                      >
                        Edit Details
                      </button>
                      {method.id !== "cod" && (
                        <button
                          type="button"
                          onClick={() => handleDeletePaymentMethod(method.id, method.label)}
                          className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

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

            <div className="rounded-2xl border border-ink/10 bg-cream/50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-ink-soft">
                    Top Announcement Banner
                  </label>
                  <p className="mt-0.5 text-[0.72rem] text-ink-soft">
                    Choose whether to show the pink bar at the top of the home page and edit its text.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      showAnnouncementBar: !settings.showAnnouncementBar,
                    })
                  }
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
                    settings.showAnnouncementBar
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-ink/15 text-ink-soft hover:bg-ink/25",
                  )}
                >
                  {settings.showAnnouncementBar ? "Showing" : "Hidden"}
                </button>
              </div>

              {settings.showAnnouncementBar && (
                <div className="mt-3 space-y-2.5">
                  <input
                    value={settings.announcementBar}
                    onChange={(e) => setSettings({ ...settings, announcementBar: e.target.value })}
                    placeholder="e.g. Free delivery across Karachi on orders above Rs. 2,000 • Use code CHEFNI10 for 10% off!"
                    className={inputClass}
                  />
                  {settings.announcementBar.trim() && (
                    <div className="rounded-xl bg-rose px-3 py-2 text-center text-xs font-semibold text-paper">
                      Preview: {settings.announcementBar}
                    </div>
                  )}
                </div>
              )}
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
                    {coupon.type === "percent"
                      ? `${coupon.value}% off`
                      : `${formatPKR(coupon.value)} off`}{" "}
                    • Min order {formatPKR(coupon.minOrder)}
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
    </div>
  );
}
