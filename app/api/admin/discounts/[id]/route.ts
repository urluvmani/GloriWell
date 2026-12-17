import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Discount } from "@/lib/models";
type Ctx = { params: Promise<{ id: string }> };
export const PUT = adminRoute(async (req: NextRequest, { params }: Ctx) => {
  const { active } = await req.json();
  return NextResponse.json(await Discount.findByIdAndUpdate((await params).id, { active: !!active }, { new: true }));
});
export const DELETE = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  await Discount.findByIdAndDelete((await params).id);
  return NextResponse.json({ ok: true });
});
