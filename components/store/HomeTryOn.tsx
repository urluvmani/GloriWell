"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import WornView from "./WornView";
import Reveal from "./Reveal";
import { formatPKR } from "@/lib/catalog";
import { wornPhotos, type Product } from "@/lib/serialize";
import { track } from "./Tracking";

export default function HomeTryOn({ products, collectionNames = {} }: { products: Product[]; collectionNames?: Record<string, string> }) {
  const [sel, setSel] = useState<Product | undefined>(products[0]);
  if (!products.length) return null;
  return (
    <section className="bg-cream-2/60 py-20 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <Reveal className="order-2 lg:order-1 min-w-0">
          <WornView photos={sel ? wornPhotos(sel) : []} alt={sel?.title || ""} className="max-w-md mx-auto shadow-[0_40px_80px_-40px_rgba(60,40,20,0.35)]" />
        </Reveal>
        <div className="order-1 lg:order-2 min-w-0">
          <Reveal>
            <p className="eyebrow mb-3">Try before you buy</p>
            <h2 className="font-display text-4xl sm:text-6xl leading-[0.95] mb-5">See it on, <span className="italic text-lilac">instantly</span></h2>
            <p className="text-ink-2 max-w-md mb-8">Tap any piece to see it being worn, so you know the size and the look before you order.</p>
          </Reveal>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
            {products.map((p) => (
              <button
                key={p._id}
                onClick={() => { setSel(p); track("TryOn", { content_ids: [p._id], content_name: p.title }); }}
                className={`shrink-0 w-24 text-left transition ${sel?._id === p._id ? "opacity-100" : "opacity-60 hover:opacity-100"}`}
              >
                <div className={`relative w-24 h-28 rounded-2xl overflow-hidden bg-cream ring-2 transition ${sel?._id === p._id ? "ring-gold" : "ring-transparent"}`}>
                  <Image src={p.images[0]} alt={p.title} fill sizes="96px" className="object-cover" />
                </div>
                <p className="text-[11px] mt-1.5 leading-tight line-clamp-2">{p.title}</p>
              </button>
            ))}
          </div>
          {sel && (
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-semibold">{formatPKR(sel.price)}</span>
              <Link href={`/products/${sel.slug}`} className="btn btn-dark">View piece</Link>
              <Link href={`/collections/${sel.collectionSlug}`} className="text-sm underline underline-offset-4">More {collectionNames[sel.collectionSlug] || "pieces"}</Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
