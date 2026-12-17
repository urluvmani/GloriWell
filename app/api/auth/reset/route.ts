import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/db";
import { User } from "@/lib/models";
import { createSession, hashPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const token = String(b.token || "");
  const password = String(b.password || "");
  if (password.length < 8 || password.length > 200) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.json({ error: "This link is not valid. Please ask for a new one." }, { status: 400 });
  await dbConnect();
  const u = await User.findOne({ resetTokenHash: crypto.createHash("sha256").update(token).digest("hex"), resetTokenExpires: { $gt: new Date() }, blocked: false });
  if (!u) return NextResponse.json({ error: "This link has expired or was already used. Please ask for a new one." }, { status: 400 });
  u.passwordHash = hashPassword(password);
  u.resetTokenHash = undefined;
  u.resetTokenExpires = undefined;
  u.lastLoginAt = new Date();
  await u.save();
  await createSession(u);
  return NextResponse.json({ ok: true, role: u.role, redirect: u.role === "admin" ? "/admin" : "/account" });
}
