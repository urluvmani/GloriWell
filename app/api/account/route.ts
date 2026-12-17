import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { User } from "@/lib/models";
import { getSession, hashPassword, verifyPassword } from "@/lib/auth";

/** Logged-in customer's own profile. */
export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ user: null });
  await dbConnect();
  const u = await User.findById(s.uid).select("name email phone address city role").lean();
  return NextResponse.json({ user: u });
}

export async function PATCH(req: NextRequest) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  await dbConnect();
  const u = await User.findById(s.uid);
  if (!u) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  if (b.name !== undefined) u.name = String(b.name).trim().slice(0, 80) || u.name;
  if (b.phone !== undefined) {
    const phone = String(b.phone).replace(/[\s-]/g, "").slice(0, 20);
    if (phone && !/^(\+?92|0)?3\d{9}$/.test(phone)) return NextResponse.json({ error: "Please enter a valid mobile number." }, { status: 400 });
    u.phone = phone;
  }
  if (b.address !== undefined) u.address = String(b.address).slice(0, 300);
  if (b.city !== undefined) u.city = String(b.city).slice(0, 60);
  if (b.newPassword) {
    if (!verifyPassword(String(b.currentPassword || ""), u.passwordHash)) return NextResponse.json({ error: "Current password is wrong." }, { status: 400 });
    if (String(b.newPassword).length < 8) return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
    u.passwordHash = hashPassword(String(b.newPassword));
  }
  await u.save();
  return NextResponse.json({ ok: true });
}
