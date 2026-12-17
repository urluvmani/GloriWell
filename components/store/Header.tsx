"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "./Cart";

export default function Header({ collections, announcement, user }: { collections: { slug: string; name: string }[]; announcement?: string; user?: { name: string; role: string } | null }) {
  const accountHref = !user ? "/login" : user.role === "admin" ? "/admin" : "/account";
  const { count, setOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setMenu(false), [pathname]);

  return (
    <>
      {announcement && (
        <div className="bg-ink text-cream text-[11px] tracking-[0.2em] uppercase text-center py-2 px-4">{announcement}</div>
      )}
      <header
        className={`sticky top-0 z-40 transition-all duration-500 ${scrolled ? "bg-cream/85 backdrop-blur-md shadow-[0_1px_0_rgba(0,0,0,0.06)]" : "bg-transparent"}`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <button aria-label="Menu" className="lg:hidden -ml-2 p-2" onClick={() => setMenu(true)}><Menu size={22} /></button>
          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium tracking-wide">
            {collections.slice(0, 5).map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} className={`relative py-1 hover:text-gold transition-colors ${pathname === `/collections/${c.slug}` ? "text-gold" : ""}`}>
                {c.name}
              </Link>
            ))}
            {collections.length > 5 && <Link href="/collections" className={`py-1 hover:text-gold ${pathname === "/collections" ? "text-gold" : ""}`}>More</Link>}
          </nav>
          <Link href="/" className="absolute left-1/2 -translate-x-1/2 font-display text-[26px] sm:text-3xl tracking-[0.12em] font-medium">
            GLORI<span className="italic text-gold">well</span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-3">
            <Link href="/search" aria-label="Search" className="p-2"><Search size={20} /></Link>
            <Link href="/track" className="hidden sm:block text-[13px] font-medium px-2">Track order</Link>
            <Link href={accountHref} aria-label={user ? "My account" : "Log in"} className="hidden sm:block p-2"><User size={20} /></Link>
            <button aria-label="Cart" onClick={() => setOpen(true)} className="relative p-2 -mr-2">
              <ShoppingBag size={21} />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-lilac text-white text-[10px] font-bold grid place-items-center px-1">{count}</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/30" onClick={() => setMenu(false)} />
            <motion.aside
              className="absolute left-0 top-0 bottom-0 w-[82%] max-w-sm bg-cream p-6 flex flex-col"
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "tween", duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between mb-10">
                <span className="font-display text-2xl tracking-[0.12em]">GLORI<span className="italic text-gold">well</span></span>
                <button onClick={() => setMenu(false)} aria-label="Close"><X /></button>
              </div>
              <nav className="flex flex-col gap-1">
                {collections.map((c, i) => (
                  <motion.div key={c.slug} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.05 }}>
                    <Link href={`/collections/${c.slug}`} className="block py-3 font-display text-3xl border-b border-cream-2">{c.name}</Link>
                  </motion.div>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-3 text-sm">
                <Link href={accountHref} className="font-semibold">{user ? `My account (${user.name.split(" ")[0]})` : "Log in / Create account"}</Link>
                <Link href="/track">Track your order</Link>
                <Link href="/search">Search</Link>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
