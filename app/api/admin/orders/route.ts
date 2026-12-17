import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Order } from "@/lib/models";

export const GET = adminRoute(async (req: NextRequest) => {
  const sp = req.nextUrl.searchParams;
  const q: Record<string, unknown> = {};
  if (sp.get("status")) q.status = sp.get("status");
  if (sp.get("fromAd") === "1") q["source.fromAd"] = true;
  const s = sp.get("q");
  if (s) { const rx = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); q.$or = [{ number: rx }, { "customer.name": rx }, { "customer.phone": rx }, { "customer.city": rx }]; }
  return NextResponse.json(await Order.find(q).sort({ createdAt: -1 }).limit(300).lean());
});
