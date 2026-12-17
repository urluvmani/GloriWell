"use client";
import Link from "next/link";
import Image from "next/image";
import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { formatPKR } from "@/lib/catalog";
import type { Product } from "@/lib/serialize";

export default function ProductCard({ p, priority = false, onTryOn }: { p: Product; priority?: boolean; onTryOn?: (p: Product) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5), my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [8, -8]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(mx, [0, 1], [-8, 8]), { stiffness: 200, damping: 20 });
  const img = p.images[0] || p.variants[0]?.image || "";
  const img2 = p.images[1] || p.variants[1]?.image;
  const sale = p.compareAtPrice && p.compareAtPrice > p.price;

  return (
    <div className="group [perspective:900px]">
      <motion.div
        ref={ref}
        style={{ rotateX: rx, rotateY: ry }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = ref.current!.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width); my.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => { mx.set(0.5); my.set(0.5); }}
        className="relative [transform-style:preserve-3d]"
      >
        <Link href={`/products/${p.slug}`} className="block relative aspect-[4/5] rounded-[1.4rem] overflow-hidden bg-cream-2">
          {img && <Image src={img} alt={p.title} fill priority={priority} sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw" className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]" />}
          {img2 && <Image src={img2} alt="" fill sizes="25vw" className="object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-700 hidden md:block" />}
          {sale && <span className="absolute top-3 left-3 bg-ink text-cream text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full">Sale</span>}
          {p.model3d?.status === "ready" && <span className="absolute top-3 right-3 bg-white/80 backdrop-blur text-[10px] font-bold tracking-widest px-2 py-1 rounded-full">3D</span>}
        </Link>
        {onTryOn && (
          <button onClick={() => onTryOn(p)} className="absolute bottom-3 left-1/2 -translate-x-1/2 [transform:translateZ(30px)] bg-white/90 backdrop-blur text-[11px] font-semibold tracking-widest uppercase px-4 py-2 rounded-full shadow-lg whitespace-nowrap">
            Try on
          </button>
        )}
      </motion.div>
      <Link href={`/products/${p.slug}`} className="block mt-3 px-1">
        <h3 className="text-sm font-medium leading-snug line-clamp-1">{p.title}</h3>
        <div className="mt-1 flex items-center gap-2 text-sm">
          <span className="font-semibold">{formatPKR(p.price)}</span>
          {sale && <span className="text-muted line-through text-xs">{formatPKR(p.compareAtPrice!)}</span>}
        </div>
        {p.variants.length > 1 && (
          <div className="mt-2 flex gap-1.5">{p.variants.map((v) => <span key={v._id} title={v.name} className="w-3 h-3 rounded-full ring-1 ring-black/10" style={{ background: v.color }} />)}</div>
        )}
      </Link>
    </div>
  );
}
