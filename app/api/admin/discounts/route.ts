import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Discount } from "@/lib/models";

export const GET = adminRoute(async () => NextResponse.json(await Discount.find().sort({ createdAt: -1 }).lean()));
export const POST = adminRoute(async (req: NextRequest) => {
  const b = await req.json();
  const code = String(b.code || "").trim().toUpperCase().replace(/\s/g, "");
  if (!code || !(Number(b.value) > 0)) return NextResponse.json({ error: "Code and value are required" }, { status: 400 });
  if (await Discount.exists({ code })) return NextResponse.json({ error: "Code already exists" }, { status: 400 });
  const d = await Discount.create({
    code, type: b.type === "fixed" ? "fixed" : "percent", value: Number(b.value), minOrder: Number(b.minOrder) || 0,
    maxUses: Number(b.maxUses) || 0, expiresAt: b.expiresAt ? new Date(b.expiresAt) : undefined, active: true,
  });
  return NextResponse.json(d);
});
