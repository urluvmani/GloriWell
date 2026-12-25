import mongoose from "mongoose";
import { dbConnect } from "./db";
import { Review } from "./models";
import { plain, type Review as R, type ReviewSummary } from "./serialize";

const PAGE = 6;

/** Approved reviews only, newest first. Pass the last review's id as `before` for the next page. */
export async function getReviews(productId: string, before?: string): Promise<{ items: R[]; more: boolean }> {
  await dbConnect();
  const docs = await Review.find({ productId, approved: true, ...(before ? { _id: { $lt: before } } : {}) })
    .sort({ _id: -1 }).limit(PAGE + 1).select("name rating text createdAt").lean();
  return { items: plain<R[]>(docs.slice(0, PAGE)), more: docs.length > PAGE };
}

/** Count and average of the approved reviews. */
export async function getReviewSummary(productId: string): Promise<ReviewSummary> {
  await dbConnect();
  const [r] = await Review.aggregate<ReviewSummary>([
    { $match: { productId: new mongoose.Types.ObjectId(productId), approved: true } },
    { $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" } } },
  ]);
  return r ? { count: r.count, average: r.average } : { count: 0, average: 0 };
}
