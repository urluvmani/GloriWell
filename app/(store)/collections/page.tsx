import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getCollections } from "@/lib/collections";
import { getProducts } from "@/lib/products";
import Reveal from "@/components/store/Reveal";

export const metadata: Metadata = { title: "All collections" };

export default async function AllCollections() {
  const [cols, products] = await Promise.all([getCollections(), getProducts({}, 200)]);
  const cover = (slug: string, image: string) => image || products.find((p) => p.collectionSlug === slug)?.images[0] || "/demo/rings-trio.webp";
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 pb-10">
      <Reveal className="text-center py-10 sm:py-14">
        <p className="eyebrow mb-3">Shop</p>
        <h1 className="font-display text-6xl sm:text-8xl">Collections</h1>
      </Reveal>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {cols.map((c, i) => (
          <Reveal key={c.slug} delay={(i % 3) * 0.06}>
            <Link href={`/collections/${c.slug}`} className="group block">
              <div className="relative aspect-[4/5] rounded-[1.5rem] overflow-hidden bg-cream-2">
                <Image src={cover(c.slug, c.image)} alt={c.name} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 text-white">
                  <p className="font-display text-3xl sm:text-4xl">{c.name}</p>
                  {c.tagline && <p className="text-xs sm:text-sm text-white/80 mt-1">{c.tagline}</p>}
                </div>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
