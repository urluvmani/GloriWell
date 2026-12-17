import { dbConnect } from "./db";
import { Product } from "./models";
import { plain, type Product as P } from "./serialize";

export async function getProducts(filter: Record<string, unknown> = {}, limit = 60): Promise<P[]> {
  await dbConnect();
  const docs = await Product.find({ status: "active", ...filter }).sort({ featured: -1, createdAt: -1 }).limit(limit).lean();
  return plain<P[]>(docs);
}

export async function getProductBySlug(slug: string): Promise<P | null> {
  await dbConnect();
  const d = await Product.findOne({ slug, status: "active" }).lean();
  return d ? plain<P>(d) : null;
}

export function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
