"use client";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "./Cart";
import { formatPKR } from "@/lib/catalog";

export default function CartDrawer({ freeShippingOver }: { freeShippingOver: number }) {
  const { items, open, setOpen, setQty, remove, subtotal } = useCart();
  const left = Math.max(0, freeShippingOver - subtotal);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <motion.aside
            className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px] bg-cream flex flex-col"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween", duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between p-5 border-b border-cream-2">
              <h2 className="font-display text-2xl">Your bag</h2>
              <button onClick={() => setOpen(false)} aria-label="Close cart"><X /></button>
            </div>
            {freeShippingOver > 0 && items.length > 0 && (
              <div className="px-5 pt-4">
                <p className="text-xs text-ink-2 mb-2">{left > 0 ? <>Add <b>{formatPKR(left)}</b> more for free delivery</> : "You've unlocked free delivery ✨"}</p>
                <div className="h-1 rounded-full bg-cream-2 overflow-hidden"><div className="h-full bg-gold transition-all duration-700" style={{ width: `${Math.min(100, (subtotal / freeShippingOver) * 100)}%` }} /></div>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 && (
                <div className="text-center py-20">
                  <p className="font-display text-2xl mb-2">Your bag is empty</p>
                  <p className="text-sm text-muted mb-6">Find something that sparkles.</p>
                  <button className="btn btn-dark" onClick={() => setOpen(false)}>Continue shopping</button>
                </div>
              )}
              {items.map((i) => (
                <div key={i.key} className="flex gap-4">
                  <div className="relative w-20 h-24 rounded-xl overflow-hidden bg-cream-2 shrink-0">
                    {i.image && <Image src={i.image} alt={i.title} fill sizes="80px" className="object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2">
                      <Link href={`/products/${i.slug}`} onClick={() => setOpen(false)} className="font-medium text-sm leading-snug">{i.title}</Link>
                      <button onClick={() => remove(i.key)} aria-label="Remove" className="text-muted"><X size={16} /></button>
                    </div>
                    {i.variant && <p className="text-xs text-muted mt-0.5">{i.variant}</p>}
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-sand rounded-full">
                        <button className="p-2" onClick={() => setQty(i.key, i.qty - 1)} aria-label="Less"><Minus size={13} /></button>
                        <span className="w-6 text-center text-sm">{i.qty}</span>
                        <button className="p-2" onClick={() => setQty(i.key, i.qty + 1)} aria-label="More"><Plus size={13} /></button>
                      </div>
                      <span className="text-sm font-semibold">{formatPKR(i.price * i.qty)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {items.length > 0 && (
              <div className="p-5 border-t border-cream-2 space-y-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{formatPKR(subtotal)}</span></div>
                <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-dark w-full">Checkout</Link>
                <Link href="/cart" onClick={() => setOpen(false)} className="block text-center text-xs underline underline-offset-4">View bag</Link>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
