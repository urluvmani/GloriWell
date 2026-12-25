"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Package, ShoppingCart, Tag, Users, Settings, LogOut, ExternalLink, UserRound, Layers, Star } from "lucide-react";

const LINKS: { href: string; label: string; icon: typeof Package; mobile?: boolean }[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/collections", label: "Collections", icon: Layers, mobile: false }, // on phones: tab on the Products page
  { href: "/admin/reviews", label: "Reviews", icon: Star, mobile: false }, // same
  { href: "/admin/customers", label: "Customers", icon: UserRound },
  { href: "/admin/visitors", label: "Ad visitors", icon: Users },
  { href: "/admin/discounts", label: "Discounts", icon: Tag },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminNav() {
  const path = usePathname();
  const router = useRouter();
  const active = (h: string) => (h === "/admin" ? path === h : path.startsWith(h));
  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/login"); router.refresh(); };
  return (
    <>
      <aside className="hidden lg:flex flex-col bg-ink text-cream p-5 sticky top-0 h-svh">
        <p className="font-display text-2xl tracking-[0.12em] mb-8">GLORI<span className="italic text-gold">well</span></p>
        <nav className="space-y-1 flex-1">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${active(l.href) ? "bg-white/10 text-white" : "text-cream/60 hover:text-white"}`}>
              <l.icon size={17} />{l.label}
            </Link>
          ))}
        </nav>
        <Link href="/" target="_blank" className="flex items-center gap-3 px-3 py-2 text-sm text-cream/60 hover:text-white"><ExternalLink size={16} />View store</Link>
        <button onClick={logout} className="flex items-center gap-3 px-3 py-2 text-sm text-cream/60 hover:text-white"><LogOut size={16} />Log out</button>
      </aside>
      {/* mobile bottom bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-ink text-cream flex justify-around py-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
        {LINKS.filter((l) => l.mobile !== false).map((l) => (
          <Link key={l.href} href={l.href} className={`flex flex-col items-center gap-0.5 text-[10px] px-1 ${active(l.href) || (l.href === "/admin/products" && (active("/admin/collections") || active("/admin/reviews"))) ? "text-gold" : "text-cream/60"}`}>
            <l.icon size={19} />{l.label.split(" ")[0]}
          </Link>
        ))}
      </nav>
    </>
  );
}
