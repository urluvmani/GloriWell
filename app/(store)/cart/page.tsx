"use client";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "@/components/store/Cart";
import { formatPKR } from "@/lib/catalog";

export default function CartPage() {
  const { items, setQty, remove, subtotal } = useCart();
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
      <h1 className="font-display text-5xl mb-8">Your bag</h1>
      {items.length === 0 ? (
        <div className="text-center py-16"><p className="text-muted mb-6">Your bag is empty.</p><Link href="/" className="btn btn-dark">Continue shopping</Link></div>
      ) : (
        <>
          <div className="divide-y divide-cream-2 border-y border-cream-2">
            {items.map((i) => (
              <div key={i.key} className="flex gap-4 py-5 items-center">
                <div className="relative w-20 h-24 rounded-xl overflow-hidden bg-cream-2 shrink-0">{i.image && <Image src={i.image} alt="" fill sizes="80px" className="object-cover" />}</div>
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${i.slug}`} className="font-medium">{i.title}</Link>
                  {i.variant && <p className="text-xs text-muted">{i.variant}</p>}
                  <div className="flex items-center border border-sand rounded-full w-fit mt-2">
                    <button className="p-2" onClick={() => setQty(i.key, i.qty - 1)}><Minus size={13} /></button><span className="w-6 text-center text-sm">{i.qty}</span><button className="p-2" onClick={() => setQty(i.key, i.qty + 1)}><Plus size={13} /></button>
                  </div>
                </div>
                <div className="text-right"><p className="font-semibold">{formatPKR(i.price * i.qty)}</p><button onClick={() => remove(i.key)} className="text-muted mt-2"><X size={16} /></button></div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-col items-end gap-4">
            <p className="text-lg">Subtotal <b>{formatPKR(subtotal)}</b></p>
            <Link href="/checkout" className="btn btn-dark w-full sm:w-auto">Checkout</Link>
          </div>
        </>
      )}
    </div>
  );
}
