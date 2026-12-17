import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Order, User } from "@/lib/models";
import { getSession, hashPassword } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  const id = (await params).id;
  const u = await User.findById(id).select("-passwordHash").lean<any>();
  if (!u) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const orders = await Order.find({ $or: [{ userId: id }, { "customer.email": u.email }] }).sort({ createdAt: -1 }).limit(100).select("number total status createdAt paymentMethod").lean();
  return NextResponse.json({ user: u, orders });
});

/** Change role, block/unblock, reset password, edit name/phone. */
export const PATCH = adminRoute(async (req: NextRequest, { params }: Ctx) => {
  const id = (await params).id;
  const me = await getSession();
  const b = await req.json();
  const u = await User.findById(id);
  if (!u) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const self = me?.uid === String(u._id);

  if (b.role !== undefined || b.blocked !== undefined) {
    const losingAdmin = u.role === "admin" && (b.role === "customer" || b.blocked === true);
    if (losingAdmin && self) return NextResponse.json({ error: "You can't remove your own admin access." }, { status: 400 });
    if (losingAdmin && (await User.countDocuments({ role: "admin", blocked: false })) <= 1) return NextResponse.json({ error: "There must be at least one admin." }, { status: 400 });
  }
  if (b.role === "admin" || b.role === "customer") u.role = b.role;
  if (typeof b.blocked === "boolean") u.blocked = b.blocked;
  if (b.name) u.name = String(b.name).trim().slice(0, 80);
  if (b.phone !== undefined) u.phone = String(b.phone).slice(0, 20);
  if (b.password) {
    if (String(b.password).length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    u.passwordHash = hashPassword(String(b.password));
  }
  await u.save();
  return NextResponse.json({ ok: true });
});
