import { dbConnect } from "@/lib/db";
import { Product } from "@/lib/models";
import { plain, type Product as P } from "@/lib/serialize";
import ProductCard from "@/components/store/ProductCard";
import SearchTracker from "@/components/store/SearchTracker";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q || "").trim().slice(0, 60);
  let results: P[] = [];
  if (q) {
    await dbConnect();
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    results = plain(await Product.find({ status: "active", $or: [{ title: rx }, { tags: rx }, { collectionSlug: rx }, { description: rx }] }).limit(40).lean());
  }
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
      <form className="max-w-xl mx-auto mb-12">
        <input name="q" defaultValue={q} autoFocus placeholder="Search rings, tops, necklaces…" className="input !h-14 !rounded-full !px-6 text-center" />
      </form>
      {q && <SearchTracker q={q} />}
      {q && <p className="text-center text-muted mb-8">{results.length} result{results.length === 1 ? "" : "s"} for “{q}”</p>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">{results.map((p) => <ProductCard key={p._id} p={p} />)}</div>
    </div>
  );
}
