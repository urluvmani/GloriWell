import { NextRequest, NextResponse } from "next/server";
import { priceCart } from "@/lib/pricing";

export async function POST(req: NextRequest) {
  const { lines, code } = await req.json();
  const r = await priceCart(lines || [], code);
  return NextResponse.json({ subtotal: r.subtotal, discount: r.discount, discountCode: r.discountCode, error: r.discountError, shipping: r.shipping, total: r.total });
}
