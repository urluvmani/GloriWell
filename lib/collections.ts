import { cache } from "react";
import { dbConnect } from "./db";
import { Collection } from "./models";
import { COLLECTIONS, type Col } from "./catalog";

const toCol = (c: any): Col => ({
  _id: String(c._id), slug: c.slug, name: c.name, tagline: c.tagline || "", image: c.image || "",
  tryOn: c.tryOn || "finger", order: c.order || 0, visible: c.visible !== false,
});

/** Writes the starting collections the first time (empty database). */
async function ensureDefaults() {
  if (await Collection.estimatedDocumentCount()) return;
  await Collection.insertMany(COLLECTIONS.map((c, i) => ({ ...c, order: i, visible: true })), { ordered: false }).catch(() => {});
}

/** All collections in display order (cached per request). Hidden ones only with includeHidden. */
export const getCollections = cache(async (includeHidden = false): Promise<Col[]> => {
  await dbConnect();
  await ensureDefaults();
  const list = await Collection.find(includeHidden ? {} : { visible: true }).sort({ order: 1, createdAt: 1 }).lean();
  return list.map(toCol);
});

export async function getCollectionBySlug(slug: string, includeHidden = false) {
  return (await getCollections(includeHidden)).find((c) => c.slug === slug);
}

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
