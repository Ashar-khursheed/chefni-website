import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Reveal } from "@/components/motion/reveal";
import { ProductFeature } from "@/components/products/product-feature";
import { breadcrumbJsonLd, JsonLd } from "@/components/seo/json-ld";
import { Arrow } from "@/components/ui/button";
import { site } from "@/lib/site";
import { getStoreProductBySlug, listProducts } from "@/lib/store";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = await getStoreProductBySlug((await params).slug);
  if (!product) return {};

  const title = `${product.name} | Order Online in Karachi`;
  return {
    title,
    description: product.summary,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `Chefni ${product.name}`,
      description: product.summary,
      url: `/products/${product.slug}`,
      images: [{ url: product.imageUrl, alt: product.imageAlt }],
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const slug = (await params).slug;
  const product = await getStoreProductBySlug(slug);
  if (!product || !product.active) notFound();

  const allProducts = await listProducts();
  const others = allProducts.filter((item) => item.slug !== product.slug).slice(0, 2);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `Chefni ${product.name}`,
    description: product.summary,
    image: product.imageUrl.startsWith("http") ? product.imageUrl : `${site.url}${product.imageUrl}`,
    category: product.category || "Frozen food",
    brand: { "@type": "Brand", name: site.name },
    url: `${site.url}/products/${product.slug}`,
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: product.currency,
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      areaServed: site.city,
    },
  };

  return (
    <>
      <div className="pb-20 pt-32 md:pb-28 md:pt-40">
        <nav aria-label="Breadcrumb" className="container-page mb-8 text-sm text-ink-soft">
          <Link href="/products" className="transition-colors hover:text-rose">
            Shop
          </Link>
          <span aria-hidden className="mx-2">
            /
          </span>
          <span className="text-ink">{product.name}</span>
        </nav>

        <ProductFeature product={product} link={false} headingLevel="h1" />
      </div>

      {others.length > 0 && (
        <section className="container-page pb-24 md:pb-32">
          <div className="grid gap-6 md:grid-cols-2">
            {others.map((other) => (
              <Reveal key={other.id}>
                <Link
                  href={`/products/${other.slug}`}
                  className="group flex items-center gap-6 rounded-[2rem] bg-sand p-5 transition-colors duration-500 hover:bg-blush md:gap-8 md:p-7"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={other.imageUrl}
                    alt=""
                    className="h-24 w-24 shrink-0 object-contain transition-transform duration-700 ease-out-expo group-hover:-rotate-6 group-hover:scale-110 md:h-28 md:w-28"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="eyebrow">Also from Chefni</p>
                    <h2 className="mt-2 text-2xl md:text-3xl">{other.name}</h2>
                    <p className="mt-1 hidden text-sm text-ink-soft sm:block">{other.summary}</p>
                  </div>
                  <span className="grid size-12 shrink-0 place-items-center rounded-full border border-ink/20 transition-colors duration-500 group-hover:border-rose group-hover:bg-rose group-hover:text-paper">
                    <Arrow className="size-5" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <JsonLd
        data={[
          productJsonLd,
          breadcrumbJsonLd([
            { name: "Shop", path: "/products" },
            { name: product.name, path: `/products/${product.slug}` },
          ]),
        ]}
      />
    </>
  );
}
