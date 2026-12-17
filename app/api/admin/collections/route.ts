import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Collection, Product } from "@/lib/models";
import { getCollections, slugify } from "@/lib/collections";

const KINDS = ["neck", "ears", "wrist", "finger"];
const t = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

/** All collections (hidden too) with how many products each has. */
export const GET = adminRoute(async () => {
  const list = await getCollections(true);
  const counts = await Product.aggregate([{ $group: { _id: "$collectionSlug", n: { $sum: 1 } } }]);
  const by = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  return NextResponse.json(list.map((c) => ({ ...c, products: by[c.slug] || 0 })));
});

export const POST = adminRoute(async (req: NextRequest) => {
  const b = await req.json();
  const name = t(b.name, 60);
  const slug = slugify(t(b.slug, 60) || name);
  if (!name || !slug) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  if (await Collection.exists({ slug })) return NextResponse.json({ error: `A collection with the link "${slug}" already exists` }, { status: 400 });
  const last = await Collection.findOne().sort({ order: -1 }).select("order").lean<{ order: number }>();
  const c = await Collection.create({
    name, slug, tagline: t(b.tagline, 140), image: t(b.image, 500),
    tryOn: KINDS.includes(b.tryOn) ? b.tryOn : "finger", visible: b.visible !== false, order: (last?.order ?? -1) + 1,
  });
  return NextResponse.json(c);
});

/** Save a new order: { ids: [...] } top to bottom. */
export const PUT = adminRoute(async (req: NextRequest) => {
  const { ids } = await req.json();
  if (!Array.isArray(ids)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  await Collection.bulkWrite(ids.filter((x) => /^[a-f0-9]{24}$/.test(String(x))).map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i } } } })));
  return NextResponse.json({ ok: true });
});
