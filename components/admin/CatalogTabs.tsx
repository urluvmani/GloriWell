import Link from "next/link";

/** Products | Collections | Reviews switch at the top of those admin pages. */
export default function CatalogTabs({ active }: { active: "products" | "collections" | "reviews" }) {
  const cls = (on: boolean) => `px-4 py-1.5 rounded-full text-sm transition ${on ? "bg-ink text-cream" : "text-ink-2 hover:text-ink"}`;
  return (
    <div className="inline-flex gap-1 p-1 rounded-full bg-cream-2 mb-5">
      <Link href="/admin/products" className={cls(active === "products")}>Products</Link>
      <Link href="/admin/collections" className={cls(active === "collections")}>Collections</Link>
      <Link href="/admin/reviews" className={cls(active === "reviews")}>Reviews</Link>
    </div>
  );
}
