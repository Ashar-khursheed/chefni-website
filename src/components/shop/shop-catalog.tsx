"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { QuickAddButton } from "@/components/shop/add-to-cart-button";
import { formatPKR, type StoreProduct } from "@/lib/store-types";
import { cn } from "@/lib/utils";

type SortMode = "featured" | "price-asc" | "price-desc" | "newest";

export function ShopCatalog({ products }: { products: StoreProduct[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<SortMode>("featured");

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "newest")
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    else sorted.sort((a, b) => Number(b.featured) - Number(a.featured));

    return sorted;
  }, [products, search, category, sort]);

  return (
    <section className="container-page pb-20">
      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-4 rounded-[1.75rem] bg-paper p-4 shadow-[0_24px_60px_-36px_rgb(61_38_48/0.3)] md:flex-row md:items-center md:justify-between md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                category === cat
                  ? "bg-rose text-paper"
                  : "bg-sand text-ink hover:bg-blush hover:text-rose",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded-full border border-ink/15 bg-cream/60 px-4 py-2 text-sm text-ink placeholder:text-ink-soft/70 focus:border-rose focus:outline-none sm:w-56"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            aria-label="Sort products"
            className="rounded-full border border-ink/15 bg-cream/60 px-4 py-2 text-sm font-medium text-ink focus:border-rose focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="mt-12 rounded-[2rem] bg-paper p-12 text-center shadow-sm">
          <p className="font-display text-2xl">No products found</p>
          <p className="mt-2 text-sm text-ink-soft">Try clearing your search or choosing another category.</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategory("All");
            }}
            className="mt-5 rounded-full bg-rose px-5 py-2.5 text-xs font-semibold text-paper hover:bg-maroon"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const hasDiscount =
              product.compareAtPrice && product.compareAtPrice > product.price;
            return (
              <article
                key={product.id}
                className="group flex flex-col rounded-[2rem] bg-paper p-5 shadow-[0_24px_60px_-36px_rgb(61_38_48/0.35)] transition-transform duration-500 ease-out-expo hover:-translate-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-sand px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-rose">
                    {product.category}
                  </span>
                  {product.stock <= 0 ? (
                    <span className="rounded-full bg-red-100 px-3 py-1 text-[0.7rem] font-semibold uppercase text-red-700">
                      Sold out
                    </span>
                  ) : hasDiscount ? (
                    <span className="rounded-full bg-petal px-3 py-1 text-[0.7rem] font-semibold uppercase text-paper">
                      Sale
                    </span>
                  ) : product.featured ? (
                    <span className="rounded-full bg-sky/35 px-3 py-1 text-[0.7rem] font-semibold uppercase text-ink">
                      Popular
                    </span>
                  ) : null}
                </div>

                <Link
                  href={`/products/${product.slug}`}
                  className={cn(
                    "relative mt-3 grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-2xl p-4",
                    product.tone === "petal" ? "bg-petal/20" : "bg-blush/70",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.imageUrl}
                    alt={product.imageAlt}
                    className="h-full max-h-48 w-auto object-contain transition-transform duration-700 ease-out-expo group-hover:scale-105"
                  />
                </Link>

                <div className="mt-4 flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link href={`/products/${product.slug}`}>
                        <h2 className="font-display text-2xl leading-tight transition-colors group-hover:text-rose">
                          {product.name}
                        </h2>
                      </Link>
                      <p className="mt-0.5 text-xs font-medium text-ink-soft">{product.weight}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-xl font-semibold text-rose">
                        {formatPKR(product.price)}
                      </p>
                      {hasDiscount && (
                        <p className="text-xs text-ink-soft line-through">
                          {formatPKR(product.compareAtPrice!)}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-soft">
                    {product.summary}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-xs font-semibold text-ink-soft underline-offset-4 hover:text-rose hover:underline"
                    >
                      View details
                    </Link>
                    <QuickAddButton product={product} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
