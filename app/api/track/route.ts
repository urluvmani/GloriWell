import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Order } from "@/lib/models";

export async function POST(req: NextRequest) {
  const { number, phone } = await req.json();
  await dbConnect();
  const o: any = await Order.findOne({ number: String(number || "").trim().toUpperCase() }).lean();
  const last = (v: string) => String(v || "").replace(/\D/g, "").slice(-10);
  if (!o || last(o.customer?.phone) !== last(phone) || last(phone).length < 10) return NextResponse.json({ error: "No order found with this number and phone." }, { status: 404 });
  return NextResponse.json({ number: o.number, key: o.accessKey });
}
