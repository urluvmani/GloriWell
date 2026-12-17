import Link from "next/link";
import HeroRing from "@/components/store/HeroRing";
import HeroFrames from "@/components/store/HeroFrames";
import { getSettings } from "@/lib/settings";
import { wornPhotos } from "@/lib/serialize";
import CollectionCarousel3D from "@/components/store/CollectionCarousel3D";
import ProductCard from "@/components/store/ProductCard";
import Reveal from "@/components/store/Reveal";
import HomeTryOn from "@/components/store/HomeTryOn";
import { getCollections } from "@/lib/collections";
import { getProducts } from "@/lib/products";
import { Truck, ShieldCheck, Sparkles, RefreshCw } from "lucide-react";

export default async function Home() {
  const [all, settings, cols] = await Promise.all([getProducts({}, 60), getSettings(), getCollections()]);
  const hero = all.find((p) => p.slug === "celeste-starlight-ring") || all.find((p) => p.collectionSlug === "rings");
  const featured = all.filter((p) => p.featured).slice(0, 8);
  const cover = (slug: string) => all.find((p) => p.collectionSlug === slug)?.images[0] || "/demo/rings-trio.webp";
  const items = cols.map((c) => ({ slug: c.slug, name: c.name, tagline: c.tagline, image: c.image || (c.slug === "rings" ? "/demo/rings-trio.webp" : cover(c.slug)) }));
  const colNames = Object.fromEntries(cols.map((c) => [c.slug, c.name]));

  return (
    <>
      {(settings.heroFrames?.length || 0) > 11 ? (
        <HeroFrames frames={settings.heroFrames!} width={settings.heroWidth || 0} height={settings.heroHeight || 0} productSlug={hero?.slug} productTitle={hero?.title} price={hero?.price} />
      ) : <HeroRing productSlug={hero?.slug} productTitle={hero?.title} price={hero?.price} />}

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
        {[
          [Truck, "Cash on delivery", "All over Pakistan"],
          [Sparkles, "Virtual try-on", "See it on before you buy"],
          [RefreshCw, "7-day exchange", "Easy and quick"],
          [ShieldCheck, "Anti-tarnish", "Made for everyday wear"],
        ].map(([Icon, t, s], i) => {
          const I = Icon as typeof Truck;
          return (
            <Reveal key={i} delay={i * 0.08} className="flex flex-col items-center gap-2">
              <span className="w-12 h-12 rounded-full bg-gold-soft grid place-items-center text-gold"><I size={20} /></span>
              <p className="font-semibold text-sm">{t as string}</p>
              <p className="text-xs text-muted">{s as string}</p>
            </Reveal>
          );
        })}
      </section>

      <CollectionCarousel3D items={items} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <Reveal className="flex items-end justify-between mb-8 gap-4">
          <div>
            <p className="eyebrow mb-2">Most loved</p>
            <h2 className="font-display text-4xl sm:text-5xl">Pieces they keep <span className="italic">reaching for</span></h2>
          </div>
          <Link href="/collections/rings" className="hidden sm:inline text-sm underline underline-offset-4">View all</Link>
        </Reveal>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
          {featured.map((p, i) => (
            <Reveal key={p._id} delay={(i % 4) * 0.07}><ProductCard p={p} /></Reveal>
          ))}
        </div>
      </section>

      <HomeTryOn collectionNames={colNames} products={all.filter((p) => wornPhotos(p).length > 0)} />

      <section className="mx-auto max-w-5xl px-6 py-20 text-center">
        <Reveal>
          <p className="eyebrow mb-4">Pay the way you like</p>
          <h2 className="font-display text-4xl sm:text-5xl mb-8">Cash on delivery, EasyPaisa, JazzCash or bank transfer</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {["Cash on Delivery", "EasyPaisa", "JazzCash", "Bank Transfer"].map((m) => (
              <span key={m} className="px-5 py-2.5 rounded-full border border-sand bg-white/60 text-sm font-medium">{m}</span>
            ))}
          </div>
        </Reveal>
      </section>
    </>
  );
}
