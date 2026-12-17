import { NextRequest, NextResponse, after } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Product } from "@/lib/models";
import { slugify } from "@/lib/products";
import { ai3dEnabled, start3dGeneration } from "@/lib/ai3d";
import { sanitizeProduct } from "@/lib/product-input";
import { getCollections } from "@/lib/collections";

export const GET = adminRoute(async () => NextResponse.json(await Product.find().sort({ createdAt: -1 }).lean()));

export const POST = adminRoute(async (req: NextRequest) => {
  const data = sanitizeProduct(await req.json());
  const cols = await getCollections(true);
  if (!cols.some((c) => c.slug === data.collectionSlug)) data.collectionSlug = cols[0]?.slug || "rings";
  let slug = slugify(data.slug || data.title || "product") || "product";
  while (await Product.exists({ slug })) slug = slug + "-" + Math.random().toString(36).slice(2, 5);
  const p = await Product.create({ ...data, slug });
  if (ai3dEnabled() && (p.tryOnImage || p.images[0])) after(() => start3dGeneration(String(p._id)).catch(console.error));
  return NextResponse.json(p);
});
