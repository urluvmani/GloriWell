export function plain<T>(doc: unknown): T {
  return JSON.parse(JSON.stringify(doc));
}

/** "Try on" photos for a product (the chosen colour's own photo first). */
export function wornPhotos(p: Pick<Product, "wornImages" | "variants">, variantIndex?: number) {
  const v = variantIndex !== undefined ? p.variants?.[variantIndex] : undefined;
  const list = [...(v?.wornImage ? [v.wornImage] : []), ...(p.wornImages || [])];
  // no colour chosen (cards, collection panel): any colour's photo will do
  if (!list.length && variantIndex === undefined) for (const x of p.variants || []) if (x.wornImage) list.push(x.wornImage);
  return Array.from(new Set(list));
}

export type Product = {
  _id: string;
  title: string;
  slug: string;
  description: string;
  collectionSlug: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  tryOnImage?: string;
  wornImages?: string[];
  tryOn?: { scale: number; x: number; y: number };
  variants: { _id: string; name: string; color: string; image?: string; tryOnImage?: string; wornImage?: string; price?: number; stock: number }[];
  stock: number;
  material?: string;
  tags: string[];
  featured: boolean;
  status: string;
  spin?: { frames: string[]; width: number; height: number };
  model3d?: { status: string; url?: string; progress?: number; error?: string };
};

export type Review = { _id: string; name: string; rating: number; text: string; createdAt: string };
export type ReviewSummary = { count: number; average: number };
