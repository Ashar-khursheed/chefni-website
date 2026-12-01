import type { Metadata } from "next";

import { breadcrumbJsonLd, JsonLd } from "@/components/seo/json-ld";
import { ShopCatalog } from "@/components/shop/shop-catalog";
import { ButtonLink } from "@/components/ui/button";
import { PageHero } from "@/components/ui/page-hero";
import { site } from "@/lib/site";
import { getStoreSettings, listProducts } from "@/lib/store";

export const dynamic = "force-dynamic";

const description =
  "Shop the Chefni range online: fully cooked Plain Egg Noodles, juicy Beef Burger Patties, and chef-crafted frozen foods delivered across Karachi.";

export const metadata: Metadata = {
  title: "Shop Online | Plain Egg Noodles & Beef Burger Patty",
  description,
  alternates: { canonical: "/products" },
  openGraph: { title: "Shop Chefni Online", description, url: "/products" },
};

export default async function ProductsPage() {
  const [products, settings] = await Promise.all([listProducts(), getStoreSettings()]);
  const enabledNames = settings.paymentMethods.filter((m) => m.enabled).map((m) => m.label);
  const paymentNote =
    enabledNames.length > 0 ? `Accepted: ${enabledNames.join(", ")}.` : "";

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Chefni products",
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: product.name,
      url: `${site.url}/products/${product.slug}`,
    })),
  };

  return (
    <>
      <PageHero
        eyebrow="Chefni Online Store"
        title="Shop the range,"
        accent="delivered frozen."
        lead={`Order chef-crafted frozen foods straight to your doorstep in Karachi. ${paymentNote}`}
      >
        <ButtonLink href="/track-order" variant="outline">
          Track an order
        </ButtonLink>
      </PageHero>

      <ShopCatalog products={products} />

      <JsonLd data={[itemListJsonLd, breadcrumbJsonLd([{ name: "Shop", path: "/products" }])]} />
    </>
  );
}
