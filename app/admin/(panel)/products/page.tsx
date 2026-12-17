import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { dbConnect } from "@/lib/db";
import { Product } from "@/lib/models";
import { formatPKR } from "@/lib/catalog";
import { getCollections } from "@/lib/collections";
import CatalogTabs from "@/components/admin/CatalogTabs";

export default async function Products() {
  await dbConnect();
  const [list, cols]: [any[], Awaited<ReturnType<typeof getCollections>>] = await Promise.all([Product.find().sort({ createdAt: -1 }).lean(), getCollections(true)]);
  const colName = (slug: string) => cols.find((c) => c.slug === slug)?.name || slug;
  return (
    <div>
      <CatalogTabs active="products" />
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-4xl">Products</h1>
        <Link href="/admin/products/new" className="btn btn-dark !h-11"><Plus size={16} /> Add product</Link>
      </div>
      <div className="card divide-y divide-cream-2">
        {list.map((p) => (
          <Link key={String(p._id)} href={`/admin/products/${p._id}`} className="flex items-center gap-4 p-3 sm:p-4 hover:bg-cream/40">
            <div className="relative w-14 h-16 rounded-lg overflow-hidden bg-cream-2 shrink-0">{p.images?.[0] && <Image src={p.images[0]} alt="" fill sizes="56px" className="object-cover" />}</div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{p.title}</p>
              <p className="text-xs text-muted">{colName(p.collectionSlug)} · Stock {p.stock}{p.status === "draft" && " · Draft"}</p>
            </div>
            <span className={`hidden sm:inline text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${p.model3d?.status === "ready" ? "bg-green-100 text-green-700" : p.model3d?.status === "processing" ? "bg-amber-100 text-amber-700" : "bg-cream-2 text-muted"}`}>
              {p.model3d?.status === "ready" ? "AI 3D" : p.model3d?.status === "processing" ? "3D…" : "Photo 3D"}
            </span>
            <span className="font-semibold text-sm">{formatPKR(p.price)}</span>
          </Link>
        ))}
        {!list.length && <p className="p-10 text-center text-muted">No products yet</p>}
      </div>
    </div>
  );
}
