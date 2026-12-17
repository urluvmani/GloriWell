import { Suspense } from "react";
import { CartProvider } from "@/components/store/Cart";
import Header from "@/components/store/Header";
import Footer from "@/components/store/Footer";
import CartDrawer from "@/components/store/CartDrawer";
import Tracking from "@/components/store/Tracking";
import SmoothScroll from "@/components/store/SmoothScroll";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/auth";
import { getCollections } from "@/lib/collections";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [s, session, cols] = await Promise.all([getSettings(), getSession(), getCollections()]);
  const nav = cols.map((c) => ({ slug: c.slug, name: c.name }));
  return (
    <CartProvider>
      <Suspense fallback={null}><Tracking pixelId={s.metaPixelId} /></Suspense>
      <SmoothScroll />
      <Header collections={nav} announcement={s.announcement} user={session ? { name: session.name, role: session.role } : null} />
      <main>{children}</main>
      <Footer collections={nav} whatsapp={s.whatsapp} instagram={s.instagram} facebook={s.facebook} />
      <CartDrawer freeShippingOver={s.freeShippingOver} />
    </CartProvider>
  );
}
