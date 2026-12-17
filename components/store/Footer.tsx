import Link from "next/link";

export default function Footer({ collections, whatsapp, instagram, facebook }: { collections: { slug: string; name: string }[]; whatsapp?: string; instagram?: string; facebook?: string }) {
  return (
    <footer className="bg-ink text-cream mt-24">
      <div className="mx-auto max-w-7xl px-6 py-16 grid gap-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-4xl tracking-[0.12em]">GLORI<span className="italic text-gold">well</span></p>
          <p className="mt-4 text-sm text-cream/60 max-w-sm leading-relaxed">Jewellery made to be lived in. Try every piece on virtually, order with cash on delivery, and wear your glow every day.</p>
        </div>
        <div>
          <p className="eyebrow !text-cream/50 mb-4">Shop</p>
          <ul className="space-y-2 text-sm">{collections.map((c) => <li key={c.slug}><Link href={`/collections/${c.slug}`} className="hover:text-gold">{c.name}</Link></li>)}</ul>
        </div>
        <div>
          <p className="eyebrow !text-cream/50 mb-4">Help</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/track" className="hover:text-gold">Track order</Link></li>
            {whatsapp && <li><a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} className="hover:text-gold">WhatsApp us</a></li>}
            {instagram && <li><a href={instagram} className="hover:text-gold">Instagram</a></li>}
            {facebook && <li><a href={facebook} className="hover:text-gold">Facebook</a></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-6 text-center text-xs text-cream/40">© {new Date().getFullYear()} GloriWell. All rights reserved.</div>
    </footer>
  );
}
