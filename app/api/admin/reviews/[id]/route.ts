import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Review } from "@/lib/models";

type Ctx = { params: Promise<{ id: string }> };

const validId = (id: string) => /^[a-f\d]{24}$/i.test(id);

/** Approve (show in the store) or hide again. */
export const PATCH = adminRoute(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const b = await req.json().catch(() => null);
  if (typeof b?.approved !== "boolean") return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  const r = validId(id) && (await Review.findByIdAndUpdate(id, { approved: b.approved }));
  return r ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
});

export const DELETE = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await Review.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
});
