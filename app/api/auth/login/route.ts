import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { User } from "@/lib/models";
import { clearFails, createSession, ensureFirstAdmin, rateLimited, recordFail, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  if (rateLimited(ip)) return NextResponse.json({ error: "Too many attempts. Please try again in 15 minutes." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || "").trim().toLowerCase().slice(0, 120);
  const password = String(b.password || "").slice(0, 200);
  if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });

  await dbConnect();
  await ensureFirstAdmin();
  const u = await User.findOne({ email });
  if (!u || !verifyPassword(password, u.passwordHash)) {
    recordFail(ip);
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }
  if (u.blocked) return NextResponse.json({ error: "This account is disabled. Please contact us on WhatsApp." }, { status: 403 });
  clearFails(ip);
  u.lastLoginAt = new Date();
  await u.save();
  await createSession(u);
  return NextResponse.json({ ok: true, role: u.role, redirect: u.role === "admin" ? "/admin" : "/account" });
}
