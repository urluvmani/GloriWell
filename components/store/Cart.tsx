"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { track } from "./Tracking";

export type CartItem = {
  key: string; productId: string; slug: string; title: string; variant?: string; image: string; price: number; qty: number;
};

type Ctx = {
  items: CartItem[]; ready: boolean; count: number; subtotal: number; open: boolean;
  setOpen: (v: boolean) => void;
  add: (i: Omit<CartItem, "key" | "qty">, qty?: number, openDrawer?: boolean) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartCtx = createContext<Ctx | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem("gw_cart") || "[]")); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("gw_cart", JSON.stringify(items)); }, [items, ready]);

  const add = useCallback<Ctx["add"]>((i, qty = 1, openDrawer = true) => {
    const key = i.productId + "|" + (i.variant || "");
    setItems((prev) => {
      const ex = prev.find((p) => p.key === key);
      if (ex) return prev.map((p) => (p.key === key ? { ...p, qty: p.qty + qty } : p));
      return [...prev, { ...i, key, qty }];
    });
    track("AddToCart", { content_ids: [i.productId], content_name: i.title, content_type: "product", value: i.price * qty, currency: "PKR" });
    if (openDrawer) setOpen(true);
  }, []);

  const value = useMemo<Ctx>(() => ({
    items, ready, open, setOpen, add,
    count: items.reduce((a, b) => a + b.qty, 0),
    subtotal: items.reduce((a, b) => a + b.qty * b.price, 0),
    setQty: (key, qty) => setItems((p) => p.map((i) => (i.key === key ? { ...i, qty: Math.max(1, qty) } : i))),
    remove: (key) => setItems((p) => p.filter((i) => i.key !== key)),
    clear: () => setItems([]),
  }), [items, ready, open, add]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside provider");
  return c;
};
