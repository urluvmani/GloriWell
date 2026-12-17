import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCollections } from "@/lib/collections";
import { getProducts } from "@/lib/products";
import CollectionView from "@/components/store/CollectionView";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCollections()).find((x) => x.slug === slug);
  return { title: c ? c.name : "Collection", description: c?.tagline };
}

export default async function CollectionPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string }> }) {
  const { slug } = await params;
  const { sort } = await searchParams;
  const cols = await getCollections();
  const idx = cols.findIndex((x) => x.slug === slug);
  if (idx < 0) notFound(); // unknown or hidden
  const c = cols[idx];
  let products = await getProducts({ collectionSlug: slug }, 120);
  if (sort === "price-asc") products = products.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") products = products.sort((a, b) => b.price - a.price);
  return (
    <CollectionView
      collection={{ slug: c.slug, name: c.name, tagline: c.tagline, tryOn: c.tryOn }}
      collections={cols.map((x) => ({ slug: x.slug, name: x.name }))}
      index={idx} products={products} sort={sort || ""}
    />
  );
}
