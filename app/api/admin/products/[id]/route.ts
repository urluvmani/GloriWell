import { NextRequest, NextResponse, after } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Product } from "@/lib/models";
import { slugify } from "@/lib/products";
import { sanitizeProduct } from "@/lib/product-input";
import { getCollections } from "@/lib/collections";
import { ai3dEnabled, start3dGeneration } from "@/lib/ai3d";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  const p = await Product.findById((await params).id).lean();
  return p ? NextResponse.json(p) : NextResponse.json({ error: "Not found" }, { status: 404 });
});

export const PUT = adminRoute(async (req: NextRequest, { params }: Ctx) => {
  const id = (await params).id;
  const data = sanitizeProduct(await req.json());
  const cols = await getCollections(true);
  if (!cols.some((c) => c.slug === data.collectionSlug)) data.collectionSlug = cols[0]?.slug || "rings";
  const before: any = await Product.findById(id).lean();
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let slug = slugify(data.slug || data.title) || before.slug;
  if (slug !== before.slug && (await Product.exists({ slug, _id: { $ne: id } }))) slug = slug + "-" + Math.random().toString(36).slice(2, 5);
  const p: any = await Product.findByIdAndUpdate(id, { ...data, slug }, { new: true });
  const srcChanged = (before.tryOnImage || before.images?.[0]) !== (p.tryOnImage || p.images?.[0]);
  if (ai3dEnabled() && srcChanged) after(() => start3dGeneration(id).catch(console.error));
  return NextResponse.json(p);
});

export const DELETE = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  await Product.findByIdAndDelete((await params).id);
  return NextResponse.json({ ok: true });
});
