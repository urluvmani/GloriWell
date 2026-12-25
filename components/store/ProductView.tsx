"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Box, Camera, Sparkles, Minus, Plus, Truck, RefreshCw, ShieldCheck, ChevronDown } from "lucide-react";
import { formatPKR, type TryOnKind } from "@/lib/catalog";
import { wornPhotos, type Product, type ReviewSummary } from "@/lib/serialize";
import { useCart } from "./Cart";
import { track } from "./Tracking";
import WornView from "./WornView";
import Stars from "./Stars";

const SpinViewer = dynamic(() => import("./SpinViewer"), { ssr: false });

type Tab = "photos" | "3d" | "tryon";

export default function ProductView({ p, tryOnKind, collectionName, whatsapp, freeShippingOver, reviews }: { p: Product; tryOnKind: TryOnKind; collectionName: string; whatsapp?: string; freeShippingOver: number; reviews: ReviewSummary }) {
  const { add } = useCart();
  const router = useRouter();
  const [vi, setVi] = useState(0);
  const variant = p.variants[vi];
  const hasSpin = (p.spin?.frames?.length || 0) > 7;
  const [tab, setTab] = useState<Tab>(hasSpin ? "3d" : "photos");
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const [open, setOpen] = useState<string | null>("details");

  const images = useMemo(() => {
    const list = variant?.image ? [variant.image, ...p.images.filter((i) => i !== variant.image)] : p.images;
    return list.length ? list : ["/demo/rings-trio.webp"];
  }, [variant, p.images]);
  const price = variant?.price || p.price;
  const worn = useMemo(() => wornPhotos(p, p.variants.length ? vi : undefined), [p, vi]);
  const stock = variant ? variant.stock : p.stock;
  const sale = p.compareAtPrice && p.compareAtPrice > price;

  useEffect(() => { setImg(0); }, [vi]);
  useEffect(() => { if (tab === "tryon" && !worn.length) setTab("photos"); }, [tab, worn.length]);
  useEffect(() => {
    track("ViewContent", { content_ids: [p._id], content_name: p.title, content_type: "product", content_category: collectionName, value: p.price, currency: "PKR" });
  }, [p._id, p.title, p.price, collectionName]);

  const item = () => ({ productId: p._id, slug: p.slug, title: p.title, variant: variant?.name, image: images[0], price });
  const buyNow = () => { add(item(), qty, false); router.push("/checkout"); };

  const tabs: { id: Tab; label: string; icon: typeof Box; show: boolean }[] = [
    { id: "photos", label: "Photos", icon: Camera, show: true },
    { id: "3d", label: "360°", icon: Box, show: hasSpin },
    { id: "tryon", label: "Try on", icon: Sparkles, show: worn.length > 0 },
  ];

  return (
    <div className="mx-auto max-w-7xl px-0 sm:px-6 pt-2 sm:pt-8 pb-28 lg:pb-10 grid lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-14">
      {/* media */}
      <div className="lg:sticky lg:top-20 self-start min-w-0">
        <div className="relative aspect-[4/5] sm:rounded-[2rem] overflow-hidden bg-[radial-gradient(circle_at_50%_35%,#fbf7f1,#ece2d5_70%,#e2d6c6)]">
          <AnimatePresence mode="wait">
            {tab === "photos" && (
              <motion.div key="photos" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div
                  className="flex w-full h-full overflow-x-auto snap-x snap-mandatory no-scrollbar"
                  onScroll={(e) => { const el = e.currentTarget; setImg(Math.round(el.scrollLeft / el.clientWidth)); }}
                  id="gallery"
                >
                  {images.map((src, i) => (
                    <div key={src + i} className="relative shrink-0 w-full h-full snap-center overflow-hidden">
                      <Image src={src} alt={p.title} fill priority={i === 0} sizes="(max-width:1024px) 100vw, 55vw" className="object-cover hover:scale-110 transition-transform duration-700" />
                    </div>
                  ))}
                </div>
                {images.length > 1 && (
                  <div className="absolute bottom-4 inset-x-0 flex justify-center gap-1.5">
                    {images.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === img ? "w-6 bg-ink" : "w-1.5 bg-ink/30"}`} />)}
                  </div>
                )}
              </motion.div>
            )}
            {tab === "3d" && hasSpin && (
              <motion.div key="3d" className="absolute inset-0" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                <SpinViewer frames={p.spin!.frames} alt={p.title} />
              </motion.div>
            )}
            {tab === "tryon" && worn.length > 0 && (
              <motion.div key="tryon" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <WornView photos={worn} alt={p.title} className="!absolute inset-0 !aspect-auto" rounded="" badge={false} />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex bg-white/75 backdrop-blur rounded-full p-1 shadow-sm z-10">
            {tabs.filter((t) => t.show).map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); if (t.id !== "photos") track(t.id === "3d" ? "View3D" : "TryOn", { content_ids: [p._id], content_name: p.title }); }}
                className={`relative flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full whitespace-nowrap text-[11px] font-semibold tracking-wider uppercase transition-colors ${tab === t.id ? "text-cream" : "text-ink"}`}
              >
                {tab === t.id && <motion.span layoutId="tabpill" className="absolute inset-0 bg-ink rounded-full" />}
                <t.icon size={13} className="relative" /><span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
        {tab === "photos" && images.length > 1 && (
          <div className="hidden sm:flex gap-3 mt-4">
            {images.map((src, i) => (
              <button key={src + i} onClick={() => { const g = document.getElementById("gallery"); g?.scrollTo({ left: i * g.clientWidth, behavior: "smooth" }); }} className={`relative w-20 h-24 rounded-xl overflow-hidden ring-2 transition ${i === img ? "ring-gold" : "ring-transparent opacity-70"}`}>
                <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* info */}
      <div className="px-4 sm:px-0 lg:pt-6 min-w-0">
        <nav className="text-xs text-muted mb-4"><Link href="/">Home</Link> / <Link href={`/collections/${p.collectionSlug}`}>{collectionName}</Link></nav>
        <h1 className="font-display text-4xl sm:text-5xl leading-[1.02]">{p.title}</h1>
        <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
          {reviews.count > 0
            ? <><Stars value={reviews.average} size={15} /><span><b>{reviews.average.toFixed(1)}</b> · {reviews.count} review{reviews.count === 1 ? "" : "s"}</span></>
            : <span className="underline underline-offset-4">Be the first to review</span>}
        </a>
        <div className="mt-4 flex items-center gap-3">
          <span className="text-2xl font-semibold">{formatPKR(price)}</span>
          {sale && <><span className="text-muted line-through">{formatPKR(p.compareAtPrice!)}</span><span className="text-xs font-bold bg-lilac-soft text-lilac px-2 py-1 rounded-full">Save {Math.round((1 - price / p.compareAtPrice!) * 100)}%</span></>}
        </div>

        {p.variants.length > 0 && (
          <div className="mt-8">
            <p className="label">Colour: <span className="normal-case font-normal tracking-normal text-ink">{variant?.name}</span></p>
            <div className="flex gap-3 mt-2">
              {p.variants.map((v, i) => (
                <button key={v._id} onClick={() => setVi(i)} aria-label={v.name} className={`w-11 h-11 rounded-full p-1 ring-2 transition ${i === vi ? "ring-ink" : "ring-transparent hover:ring-sand"}`}>
                  <span className="block w-full h-full rounded-full ring-1 ring-black/10" style={{ background: v.color }} />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex gap-3">
          <div className="flex items-center border border-sand rounded-full h-12">
            <button className="px-4 h-full" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less"><Minus size={14} /></button>
            <span className="w-6 text-center">{qty}</span>
            <button className="px-4 h-full" onClick={() => setQty(qty + 1)} aria-label="More"><Plus size={14} /></button>
          </div>
          <button disabled={stock <= 0} onClick={() => add(item(), qty)} className="btn btn-light flex-1">{stock <= 0 ? "Sold out" : "Add to bag"}</button>
        </div>
        <button disabled={stock <= 0} onClick={buyNow} className="btn btn-dark w-full mt-3">Buy it now</button>
        {whatsapp && (
          <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi GloriWell! I want to order: ${p.title}${variant ? " (" + variant.name + ")" : ""}`)}`} onClick={() => track("Contact", { content_name: p.title })} className="mt-3 block text-center text-sm underline underline-offset-4">Order on WhatsApp</a>
        )}
        {stock > 0 && stock <= 5 && <p className="mt-3 text-sm text-lilac font-medium">Only {stock} left</p>}

        <div className="mt-8 grid grid-cols-3 gap-2 text-center text-[11px]">
          {[[Truck, freeShippingOver ? `Free delivery over ${formatPKR(freeShippingOver)}` : "Fast delivery"], [RefreshCw, "7-day exchange"], [ShieldCheck, "Cash on delivery"]].map(([I, t], i) => {
            const Icon = I as typeof Truck;
            return <div key={i} className="card p-3 flex flex-col items-center gap-1.5"><Icon size={18} className="text-gold" />{t as string}</div>;
          })}
        </div>

        <div className="mt-8 divide-y divide-cream-2 border-y border-cream-2">
          {[
            ["details", "Description", p.description],
            ["material", "Material & care", `${p.material || "Premium plated metal"}. Keep away from perfume and water, store in the GloriWell pouch, wipe with a soft cloth.`],
            ["shipping", "Delivery & payment", "Delivered in 3–5 working days all over Pakistan. Pay cash on delivery, or pay in advance by EasyPaisa, JazzCash or bank transfer."],
          ].map(([id, title, body]) => (
            <div key={id}>
              <button onClick={() => setOpen(open === id ? null : id)} className="w-full flex justify-between items-center py-4 text-sm font-semibold">
                {title}<ChevronDown size={16} className={`transition-transform ${open === id ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence initial={false}>
                {open === id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <p className="pb-4 text-sm text-ink-2 leading-relaxed whitespace-pre-line">{body}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* mobile sticky bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-cream/95 backdrop-blur border-t border-cream-2 px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))] flex items-center gap-3">
        <div className="min-w-0 flex-1"><p className="text-xs truncate">{p.title}</p><p className="font-semibold text-sm">{formatPKR(price)}</p></div>
        <button disabled={stock <= 0} onClick={() => add(item(), qty)} className="btn btn-dark !h-11 !px-5">Add to bag</button>
      </div>
    </div>
  );
}
