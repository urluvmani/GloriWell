import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, getProducts } from "@/lib/products";
import { getCollections } from "@/lib/collections";
import { getSettings } from "@/lib/settings";
import { getReviews, getReviewSummary } from "@/lib/reviews";
import ProductView from "@/components/store/ProductView";
import Reviews from "@/components/store/Reviews";
import ProductCard from "@/components/store/ProductCard";
import Reveal from "@/components/store/Reveal";
import { check3dGeneration } from "@/lib/ai3d";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return {};
  return { title: p.title, description: p.description.slice(0, 155), openGraph: { images: p.images.slice(0, 1) } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let p = await getProductBySlug(slug);
  if (!p) notFound();
  if (p.model3d?.status === "processing") {
    await check3dGeneration(p._id).catch(() => null);
    p = (await getProductBySlug(slug))!;
  }
  const c = (await getCollections(true)).find((x) => x.slug === p.collectionSlug) || { name: "Shop", tryOn: "finger" as const, slug: p.collectionSlug };
  const [related, s, reviews, summary] = await Promise.all([getProducts({ collectionSlug: p.collectionSlug, _id: { $ne: p._id } }, 4), getSettings(), getReviews(p._id), getReviewSummary(p._id)]);
  return (
    <>
      <ProductView p={p} tryOnKind={c.tryOn} collectionName={c.name} whatsapp={s.whatsapp} freeShippingOver={s.freeShippingOver} reviews={summary} />
      <Reviews key={p._id} productId={p._id} initial={reviews.items} initialMore={reviews.more} initialSummary={summary} />
      {related.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
          <Reveal><h2 className="font-display text-4xl mb-8">You may also <span className="italic">love</span></h2></Reveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {related.map((r) => <ProductCard key={r._id} p={r} />)}
          </div>
        </section>
      )}
    </>
  );
}
