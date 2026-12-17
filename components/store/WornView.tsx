"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";

/**
 * "Try on": shows the admin's photos of the piece being worn. Each photo eases in with a slow,
 * gentle zoom; several photos get small dots to switch between them.
 */
export default function WornView({ photos, alt, className = "", rounded = "rounded-[1.75rem]", badge = true }: { photos: string[]; alt: string; className?: string; rounded?: string; badge?: boolean }) {
  const [i, setI] = useState(0);
  const key = photos.join("|");
  useEffect(() => setI(0), [key]);
  const src = photos[Math.min(i, photos.length - 1)];

  if (!src) return (
    <div className={`${className} ${rounded} aspect-[4/5] grid place-items-center bg-cream-2 text-sm text-muted`}>Try-on photo coming soon</div>
  );

  return (
    <div className={`${className} relative ${rounded} overflow-hidden aspect-[4/5] bg-cream-2`}>
      <AnimatePresence initial={false}>
        <motion.div key={src} className="absolute inset-0"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <motion.img src={src} alt={`${alt} — worn`} draggable={false}
            className="w-full h-full object-cover select-none"
            initial={{ scale: 1.12 }} animate={{ scale: 1.02 }} transition={{ duration: 6, ease: [0.22, 1, 0.36, 1] }} />
        </motion.div>
      </AnimatePresence>
      {badge && <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-cream/85 backdrop-blur px-3 py-1.5 text-[10px] font-semibold tracking-widest uppercase">
        <Sparkles size={12} className="text-gold" /> Try-on
      </span>}
      {photos.length > 1 && (
        <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5">
          {photos.map((p, k) => (
            <button key={p} onClick={() => setI(k)} aria-label={`Photo ${k + 1}`}
              className={`h-1.5 rounded-full transition-all ${k === i ? "w-6 bg-ink" : "w-1.5 bg-ink/30"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
