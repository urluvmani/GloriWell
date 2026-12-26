
const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const str = (v: unknown, n = 2000) => String(v ?? "").slice(0, n);

/** Whitelists the fields the admin can set on a product. */
export function sanitizeProduct(b: any) {
  const col = String(b.collectionSlug || "").trim().slice(0, 60); // existence checked by the API route
  return {
    title: str(b.title, 140).trim(),
    slug: str(b.slug, 90).trim(),
    description: str(b.description, 2000),
    collectionSlug: col,
    price: num(b.price),
    compareAtPrice: b.compareAtPrice ? num(b.compareAtPrice) : undefined,
    images: Array.isArray(b.images) ? b.images.map((x: unknown) => str(x, 500)).slice(0, 12) : [],
    tryOnImage: str(b.tryOnImage, 500),
    wornImages: Array.isArray(b.wornImages) ? b.wornImages.map((x: unknown) => str(x, 500)).filter(Boolean).slice(0, 8) : [],
    tryOn: { scale: num(b.tryOn?.scale, 1), x: num(b.tryOn?.x), y: num(b.tryOn?.y) },
    variants: Array.isArray(b.variants)
      ? b.variants.slice(0, 20).map((v: any) => ({
          ...(v._id && /^[a-f0-9]{24}$/.test(v._id) ? { _id: v._id } : {}),
          name: str(v.name, 60) || "Default", color: str(v.color, 20) || "#c0b4dc", image: str(v.image, 500), tryOnImage: str(v.tryOnImage, 500), wornImage: str(v.wornImage, 500),
          price: v.price ? num(v.price) : undefined, stock: num(v.stock, 0),
        }))
      : [],
    spin: {
      frames: Array.isArray(b.spin?.frames) ? b.spin.frames.map((x: unknown) => str(x, 500)).slice(0, 180) : [],
      width: num(b.spin?.width), height: num(b.spin?.height),
    },
    stock: num(b.stock, 0),
    material: str(b.material, 300),
    tags: Array.isArray(b.tags) ? b.tags.map((t: unknown) => str(t, 40).trim()).filter(Boolean) : String(b.tags || "").split(",").map((t) => t.trim()).filter(Boolean),
    featured: !!b.featured,
    status: b.status === "draft" ? "draft" : "active",
  };
}
