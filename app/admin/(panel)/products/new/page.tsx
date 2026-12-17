import ProductForm from "@/components/admin/ProductForm";
import { getCollections } from "@/lib/collections";

export default async function NewProduct({ searchParams }: { searchParams: Promise<{ collection?: string }> }) {
  const [cols, { collection }] = await Promise.all([getCollections(true), searchParams]);
  // ?collection=slug puts the chosen one first, so it is pre-selected
  const sorted = collection ? [...cols].sort((a, b) => (a.slug === collection ? -1 : b.slug === collection ? 1 : 0)) : cols;
  return <ProductForm collections={sorted} />;
}
