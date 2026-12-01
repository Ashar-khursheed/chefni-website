"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import {
  formatPKR,
  PRESET_PRODUCT_IMAGES,
  type ProductFact,
  type StoreProduct,
} from "@/lib/store-types";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-xl border border-ink/15 bg-cream/60 px-3.5 py-2.5 text-sm text-ink focus:border-rose focus:bg-paper focus:outline-none";

type FormState = {
  id?: string;
  name: string;
  slug: string;
  strapline: string;
  category: string;
  price: string;
  compareAtPrice: string;
  weight: string;
  stock: string;
  summary: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  tone: "blush" | "petal";
  featured: boolean;
  active: boolean;
  facts: ProductFact[];
};

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  strapline: "Chefni Kitchen",
  category: "Frozen Foods",
  price: "550",
  compareAtPrice: "",
  weight: "450 g",
  stock: "25",
  summary: "",
  description: "",
  imageUrl: "/images/products/noodle-bowl.webp",
  imageAlt: "",
  tone: "blush",
  featured: true,
  active: true,
  facts: [
    { label: "Storage", value: "Keep frozen" },
    { label: "Pack size", value: "450 g" },
  ],
};

function toFormState(product: StoreProduct): FormState {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    strapline: product.strapline,
    category: product.category,
    price: String(product.price),
    compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : "",
    weight: product.weight,
    stock: String(product.stock),
    summary: product.summary,
    description: product.description,
    imageUrl: product.imageUrl,
    imageAlt: product.imageAlt,
    tone: product.tone,
    featured: product.featured,
    active: product.active,
    facts: product.facts.length > 0 ? product.facts : [{ label: "Storage", value: "Keep frozen" }],
  };
}

export function ProductsManager({ initialProducts }: { initialProducts: StoreProduct[] }) {
  const [products, setProducts] = useState<StoreProduct[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  function openNew() {
    setForm(EMPTY_FORM);
    setError("");
    setModalOpen(true);
  }

  function openEdit(product: StoreProduct) {
    setForm(toFormState(product));
    setError("");
    setModalOpen(true);
  }

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || "Upload failed.");
      } else {
        setForm((prev) => ({ ...prev, imageUrl: data.url! }));
      }
    } catch {
      setError("Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name,
        slug: form.slug || undefined,
        strapline: form.strapline,
        category: form.category,
        price: Number(form.price) || 0,
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        weight: form.weight,
        stock: Number(form.stock) || 0,
        summary: form.summary,
        description: form.description,
        imageUrl: form.imageUrl,
        imageAlt: form.imageAlt || `Chefni ${form.name}`,
        tone: form.tone,
        featured: form.featured,
        active: form.active,
        facts: form.facts.filter((f) => f.label.trim() && f.value.trim()),
      };

      const isEdit = Boolean(form.id);
      const res = await fetch(isEdit ? `/api/products/${form.id}` : "/api/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { product?: StoreProduct; error?: string };
      if (!res.ok || !data.product) {
        setError(data.error || "Failed to save product.");
        setSaving(false);
        return;
      }

      if (isEdit) {
        setProducts((prev) => prev.map((p) => (p.id === data.product!.id ? data.product! : p)));
      } else {
        setProducts((prev) => [data.product!, ...prev]);
      }
      setModalOpen(false);
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(product: StoreProduct) {
    const res = await fetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !product.active }),
    });
    const data = (await res.json()) as { product?: StoreProduct };
    if (res.ok && data.product) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? data.product! : p)));
    }
  }

  async function handleDelete(product: StoreProduct) {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
    const res = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    }
  }

  return (
    <div>
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name or category..."
          className="w-full max-w-sm rounded-full border border-ink/15 bg-paper px-4 py-2.5 text-sm focus:border-rose focus:outline-none"
        />
        <Button type="button" onClick={openNew}>
          + Add New Product
        </Button>
      </div>

      {/* Product cards/table */}
      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((product) => (
          <div
            key={product.id}
            className="flex flex-col rounded-[1.75rem] bg-paper p-5 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-blush/70 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-sand px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase text-rose">
                    {product.category}
                  </span>
                  {product.featured && (
                    <span className="rounded-full bg-sky/35 px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase text-ink">
                      Featured
                    </span>
                  )}
                  {!product.active && (
                    <span className="rounded-full bg-ink/15 px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase text-ink-soft">
                      Hidden
                    </span>
                  )}
                </div>
                <h2 className="mt-1.5 truncate font-display text-xl text-ink">{product.name}</h2>
                <p className="text-xs text-ink-soft">{product.weight}</p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-bold text-rose">{formatPKR(product.price)}</span>
                  {product.compareAtPrice && product.compareAtPrice > product.price && (
                    <span className="text-xs text-ink-soft line-through">
                      {formatPKR(product.compareAtPrice)}
                    </span>
                  )}
                  <span
                    className={cn(
                      "ml-auto rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold",
                      product.stock <= 10
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-700",
                    )}
                  >
                    Stock: {product.stock}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-soft">
              {product.summary}
            </p>

            <div className="mt-auto flex items-center gap-2 border-t border-ink/10 pt-4">
              <button
                type="button"
                onClick={() => openEdit(product)}
                className="flex-1 rounded-full bg-sand px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-rose hover:text-paper"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleToggleActive(product)}
                className="rounded-full border border-ink/15 px-3 py-2 text-xs font-semibold text-ink-soft hover:border-ink hover:text-ink"
              >
                {product.active ? "Hide" : "Publish"}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(product)}
                className="rounded-full border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-[2rem] bg-paper p-6 shadow-2xl md:p-8">
            <div className="flex items-center justify-between border-b border-ink/10 pb-4">
              <h2 className="font-display text-2xl">
                {form.id ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="grid size-9 place-items-center rounded-full bg-sand text-ink hover:bg-blush"
              >
                <CloseIcon className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                    Product Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Chicken Shami Kabab"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                    Category *
                  </label>
                  <input
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Noodles, Burgers & Patties"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                    Price (PKR) *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                    Compare-at Price (optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.compareAtPrice}
                    onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                    placeholder="Original price for sale badge"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                    Weight / Pack Size *
                  </label>
                  <input
                    required
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: e.target.value })}
                    placeholder="e.g. 450 g or 6 Pieces"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                    Stock Quantity *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                    Strapline
                  </label>
                  <input
                    value={form.strapline}
                    onChange={(e) => setForm({ ...form, strapline: e.target.value })}
                    placeholder="Short eyebrow label"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                    Card Accent Tone
                  </label>
                  <select
                    value={form.tone}
                    onChange={(e) => setForm({ ...form, tone: e.target.value as "blush" | "petal" })}
                    className={inputClass}
                  >
                    <option value="blush">Blush Pink</option>
                    <option value="petal">Candy Petal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                  Short Summary *
                </label>
                <input
                  required
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="One-line summary shown on shop cards"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-ink-soft">
                  Full Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Detailed description for the product page"
                  className={inputClass}
                />
              </div>

              {/* Image Upload & Picker */}
              <div className="rounded-2xl border border-ink/10 bg-cream/50 p-4">
                <label className="block text-xs font-semibold uppercase text-ink-soft">
                  Product Image
                </label>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <div className="grid size-20 place-items-center rounded-xl bg-blush/70 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.imageUrl}
                      alt="Preview"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      value={form.imageUrl}
                      onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                      placeholder="/images/products/noodle-bowl.webp or https://..."
                      className={inputClass}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-paper hover:bg-rose">
                        {uploading ? "Uploading..." : "Upload Image"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/avif"
                          onChange={handleUpload}
                          className="hidden"
                        />
                      </label>
                      {PRESET_PRODUCT_IMAGES.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => setForm({ ...form, imageUrl: preset.url })}
                          className="rounded-full bg-sand px-3 py-1 text-[0.7rem] font-semibold text-ink hover:bg-blush"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="size-4 accent-rose"
                  />
                  Show in Featured Products on Home
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="size-4 accent-rose"
                  />
                  Published (visible in Shop)
                </label>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-ink/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink"
                >
                  Cancel
                </button>
                <Button type="submit" disabled={saving || uploading}>
                  {saving ? "Saving..." : form.id ? "Save Changes" : "Create Product"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
