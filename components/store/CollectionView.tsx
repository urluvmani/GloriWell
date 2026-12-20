"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X, Sparkles } from "lucide-react";
import ProductCard from "./ProductCard";
import WornView from "./WornView";
import Reveal from "./Reveal";
import { formatPKR, type TryOnKind } from "@/lib/catalog";
import { wornPhotos, type Product } from "@/lib/serialize";
import { track } from "./Tracking";

type C = { slug: string; name: string; tagline: string; tryOn: TryOnKind };

export default function CollectionView({ collection, collections, index, products, sort }: { collection: C; collections: { slug: string; name: string }[]; index: number; products: Product[]; sort: string }) {
  const router = useRouter();
  const hasWorn = (p: Product) => wornPhotos(p).length > 0;
  const [sel, setSel] = useState<Product | undefined>(products.find(hasWorn));
  const [sheet, setSheet] = useState(false);
  useEffect(() => { track("ViewContent", { content_type: "product_group", content_category: collection.name }); }, [collection.name]);

  const tryOn = (p: Product) => {
    setSel(p);
    if (window.innerWidth < 1024) setSheet(true);
    track("TryOn", { content_ids: [p._id], content_name: p.title });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 pb-10">
      <Reveal className="text-center py-10 sm:py-14">
        <p className="eyebrow mb-3">Collection {String(index + 1).padStart(2, "0")}</p>
        <h1 className="font-display text-5xl sm:text-8xl leading-[0.95] break-words">{collection.name}</h1>
        <p className="mt-3 text-ink-2">{collection.tagline}</p>
      </Reveal>

      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-8 -mx-4 px-4 sm:justify-center">
        {collections.map((c) => (
          <Link key={c.slug} href={`/collections/${c.slug}`} className={`shrink-0 px-4 py-2 rounded-full text-sm border transition ${c.slug === collection.slug ? "bg-ink text-cream border-ink" : "border-sand hover:border-ink"}`}>{c.name}</Link>
        ))}
      </div>

      <div className={`grid ${sel ? "lg:grid-cols-[1fr_380px]" : ""} gap-10 items-start`}>
        <div className="min-w-0">
          <div className="flex items-center justify-between mb-6 text-sm">
            <span className="text-muted">{products.length} pieces</span>
            <select value={sort} onChange={(e) => router.push(`?sort=${e.target.value}`, { scroll: false })} className="bg-transparent border border-sand rounded-full px-3 py-1.5">
              <option value="">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </div>
          {products.length === 0 ? (
            <div className="text-center py-24 card"><p className="font-display text-3xl">New pieces arriving soon</p><p className="text-muted text-sm mt-2">Check back shortly ✨</p></div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-6">
              {products.map((p, i) => (
                <Reveal key={p._id} delay={(i % 3) * 0.06}><ProductCard p={p} priority={i < 4} onTryOn={hasWorn(p) ? tryOn : undefined} /></Reveal>
              ))}
            </div>
          )}
        </div>

        {/* desktop sticky try-on */}
        <aside className={`hidden ${sel ? "lg:block" : ""} sticky top-24`}>
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4"><Sparkles size={16} className="text-gold" /><p className="font-semibold text-sm">Virtual try-on</p></div>
            <WornView photos={sel ? wornPhotos(sel) : []} alt={sel?.title || ""} badge={false} rounded="rounded-2xl" />
            {sel && (
              <div className="mt-4 flex items-center justify-between">
                <div><p className="text-sm font-medium">{sel.title}</p><p className="text-sm text-muted">{formatPKR(sel.price)}</p></div>
                <Link href={`/products/${sel.slug}`} className="btn btn-dark !h-10 !px-5 !text-xs">View</Link>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* mobile floating button + bottom sheet */}
      {products.some(hasWorn) && (
        <button onClick={() => setSheet(true)} className="lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-30 btn btn-dark shadow-2xl"><Sparkles size={16} /> Try on</button>
      )}
      <AnimatePresence>
        {sheet && (
          <motion.div className="lg:hidden fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/40" onClick={() => setSheet(false)} />
            <motion.div
              className="absolute bottom-0 inset-x-0 bg-cream rounded-t-[2rem] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] max-h-[92svh] overflow-y-auto"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "tween", duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between mb-3">
                <p className="font-display text-2xl">Try on</p>
                <button onClick={() => setSheet(false)} aria-label="Close"><X /></button>
              </div>
              <WornView photos={sel ? wornPhotos(sel) : []} alt={sel?.title || ""} className="max-w-[320px] mx-auto" badge={false} rounded="rounded-2xl" />
              <div className="flex gap-3 overflow-x-auto no-scrollbar mt-4 -mx-5 px-5">
                {products.filter(hasWorn).map((p) => (
                  <button key={p._id} onClick={() => setSel(p)} className={`shrink-0 w-20 rounded-xl overflow-hidden ring-2 ${sel?._id === p._id ? "ring-gold" : "ring-transparent"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.images[0]} alt={p.title} className="w-20 h-24 object-cover" />
                  </button>
                ))}
              </div>
              {sel && <Link href={`/products/${sel.slug}`} className="btn btn-dark w-full mt-4">View {sel.title} · {formatPKR(sel.price)}</Link>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
