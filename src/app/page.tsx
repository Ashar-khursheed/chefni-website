import { Hero } from "@/components/home/hero";
import { ChefniAi, FeaturedAndDifference, OrderAndFind, OurStory, Testimonials } from "@/components/home/sections";
import { getStoreSettings, listProducts } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, settings] = await Promise.all([listProducts(), getStoreSettings()]);

  return (
    <>
      {settings.showAnnouncementBar && settings.announcementBar.trim() && (
        <div className="bg-rose pt-20 text-center text-xs font-semibold tracking-wide text-paper">
          <div className="container-page py-2.5">{settings.announcementBar}</div>
        </div>
      )}
      <Hero />
      <FeaturedAndDifference products={products} />
      <OrderAndFind />
      <ChefniAi />
      <OurStory />
      <Testimonials />
    </>
  );
}
