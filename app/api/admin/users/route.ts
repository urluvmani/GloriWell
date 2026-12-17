import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Order, User } from "@/lib/models";
import { hashPassword } from "@/lib/auth";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** All accounts with their order count and total spent. ?q= search, ?role=admin|customer */
export const GET = adminRoute(async (req: NextRequest) => {
  const q = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 60);
  const role = req.nextUrl.searchParams.get("role");
  const filter: Record<string, unknown> = {};
  if (q) filter.$or = [{ name: new RegExp(esc(q), "i") }, { email: new RegExp(esc(q), "i") }, { phone: new RegExp(esc(q), "i") }];
  if (role === "admin" || role === "customer") filter.role = role;
  const users = await User.find(filter).select("-passwordHash").sort({ createdAt: -1 }).limit(300).lean<any[]>();
  const stats = await Order.aggregate([
    { $match: { userId: { $in: users.map((u) => u._id) }, status: { $ne: "cancelled" } } },
    { $group: { _id: "$userId", orders: { $sum: 1 }, spent: { $sum: "$total" }, last: { $max: "$createdAt" } } },
  ]);
  const by = new Map(stats.map((s) => [String(s._id), s]));
  return NextResponse.json(users.map((u) => ({ ...u, orders: by.get(String(u._id))?.orders || 0, spent: by.get(String(u._id))?.spent || 0, lastOrder: by.get(String(u._id))?.last || null })));
});

/** Admin creates an account (e.g. another admin or staff member). */
export const POST = adminRoute(async (req: NextRequest) => {
  const b = await req.json();
  const name = String(b.name || "").trim().slice(0, 80);
  const email = String(b.email || "").trim().toLowerCase().slice(0, 120);
  const password = String(b.password || "");
  const role = b.role === "admin" ? "admin" : "customer";
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Name and a valid email are required." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  if (await User.exists({ email })) return NextResponse.json({ error: "An account with this email already exists — change its role from the list instead." }, { status: 409 });
  const u = await User.create({ name, email, phone: String(b.phone || "").slice(0, 20), passwordHash: hashPassword(password), role });
  return NextResponse.json({ _id: u._id });
});
