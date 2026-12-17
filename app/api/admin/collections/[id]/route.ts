import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Collection, Product } from "@/lib/models";
import { slugify } from "@/lib/collections";

type Ctx = { params: Promise<{ id: string }> };
const KINDS = ["neck", "ears", "wrist", "finger"];
const t = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

async function find(params: Ctx["params"]) {
  const { id } = await params;
  return /^[a-f0-9]{24}$/.test(id) ? Collection.findById(id) : null;
}

export const PATCH = adminRoute(async (req: NextRequest, { params }: Ctx) => {
  const c: any = await find(params);
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = await req.json();
  if (b.name !== undefined) { const n = t(b.name, 60); if (!n) return NextResponse.json({ error: "Name is required" }, { status: 400 }); c.name = n; }
  if (b.tagline !== undefined) c.tagline = t(b.tagline, 140);
  if (b.image !== undefined) c.image = t(b.image, 500);
  if (b.tryOn !== undefined && KINDS.includes(b.tryOn)) c.tryOn = b.tryOn;
  if (b.visible !== undefined) {
    if (!b.visible && c.visible && (await Collection.countDocuments({ visible: true })) <= 1) return NextResponse.json({ error: "At least one collection must stay visible" }, { status: 400 });
    c.visible = !!b.visible;
  }
  // changing the link moves its products along with it
  if (b.slug !== undefined) {
    const slug = slugify(t(b.slug, 60));
    if (!slug) return NextResponse.json({ error: "Link can't be empty" }, { status: 400 });
    if (slug !== c.slug) {
      if (await Collection.exists({ slug })) return NextResponse.json({ error: `"${slug}" is already used by another collection` }, { status: 400 });
      await Product.updateMany({ collectionSlug: c.slug }, { $set: { collectionSlug: slug } });
      c.slug = slug;
    }
  }
  await c.save();
  return NextResponse.json(c);
});

/** Delete. If it still has products, ?moveTo=<slug> moves them to another collection first. */
export const DELETE = adminRoute(async (req: NextRequest, { params }: Ctx) => {
  const c: any = await find(params);
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if ((await Collection.countDocuments()) <= 1) return NextResponse.json({ error: "You need at least one collection" }, { status: 400 });
  const count = await Product.countDocuments({ collectionSlug: c.slug });
  if (count) {
    const moveTo = req.nextUrl.searchParams.get("moveTo") || "";
    if (!moveTo || moveTo === c.slug || !(await Collection.exists({ slug: moveTo })))
      return NextResponse.json({ error: `This collection has ${count} products. Choose where to move them first.`, products: count }, { status: 409 });
    await Product.updateMany({ collectionSlug: c.slug }, { $set: { collectionSlug: moveTo } });
  }
  await c.deleteOne();
  if (c.visible && !(await Collection.exists({ visible: true }))) await Collection.updateOne({}, { $set: { visible: true } });
  return NextResponse.json({ ok: true, moved: count });
});
