import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Product, Review } from "@/lib/models";

const PAGE = 50;

/** Reviews waiting for approval, or the published ones with ?show=published. Newest first. `before` = last review id of the previous page. */
export const GET = adminRoute(async (req: NextRequest) => {
  const before = req.nextUrl.searchParams.get("before") || "";
  // "not true" rather than false, so nothing can fall between the two lists
  const approved = req.nextUrl.searchParams.get("show") === "published" ? true : { $ne: true };
  const docs = await Review.find({ approved, ...(/^[a-f\d]{24}$/i.test(before) ? { _id: { $lt: before } } : {}) }).sort({ _id: -1 }).limit(PAGE + 1).lean<any[]>();
  const items = docs.slice(0, PAGE);
  const products = await Product.find({ _id: { $in: items.map((r) => r.productId) } }).select("title slug").lean<any[]>();
  const byId = new Map(products.map((p) => [String(p._id), { title: p.title, slug: p.slug }]));
  const pending = await Review.countDocuments({ approved: { $ne: true } });
  return NextResponse.json({ pending, items: items.map((r) => ({ ...r, product: byId.get(String(r.productId)) || null })), more: docs.length > PAGE });
});
