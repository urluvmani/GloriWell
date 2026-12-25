import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";
import { Product, Review } from "@/lib/models";
import { checkReview } from "@/lib/review-input";
import { getReviews } from "@/lib/reviews";

const WINDOW = 15 * 60 * 1000;
const MAX_PER_WINDOW = 5; // per IP address

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const validId = (v: unknown): v is string => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

/** Next page of a product's reviews. */
export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("productId");
  const before = req.nextUrl.searchParams.get("before") || undefined;
  if (!validId(productId) || (before && !validId(before))) return fail("Reviews not found.", 400);
  try {
    return NextResponse.json(await getReviews(productId, before));
  } catch (e) {
    console.error(e);
    return fail("Could not load reviews. Please try again.", 500);
  }
}

/** Anyone can post a review: no account or order needed. It waits for approval in Admin → Reviews before it shows. */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return fail("Could not read your review. Please try again.", 400);
  // hidden field that people never see; only bots fill it in
  if (b.fax_ext) return fail("Could not send your review. Please reload the page and try again.", 400);
  const checked = checkReview(b);
  if ("error" in checked) return fail(checked.error, 400);
  if (!validId(b.productId)) return fail("This product is no longer available.", 404);

  try {
    await dbConnect();
    if (!(await Product.exists({ _id: b.productId, status: "active" }))) return fail("This product is no longer available.", 404);

    // Counted in the database, not in memory, so the limit also holds across Vercel instances.
    const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
    const ipHash = crypto.createHmac("sha256", process.env.AUTH_SECRET || "dev-secret-change-me").update("review:" + ip).digest("hex");
    if (await Review.exists({ productId: b.productId, name: checked.data.name, text: checked.data.text })) return fail("This review has already been sent.", 409);
    if ((await Review.countDocuments({ ipHash, createdAt: { $gt: new Date(Date.now() - WINDOW) } })) >= MAX_PER_WINDOW) return fail("Too many reviews in a short time. Please try again in 15 minutes.", 429);

    await Review.create({ productId: new mongoose.Types.ObjectId(b.productId), ...checked.data, ipHash });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    console.error(e);
    return fail("Could not send your review. Please try again.", 500);
  }
}
