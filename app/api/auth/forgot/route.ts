import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/db";
import { User } from "@/lib/models";
import { rateLimited, recordFail } from "@/lib/auth";
import { mailConfigured, sendMail } from "@/lib/mail";
import { resetPasswordEmail } from "@/lib/emails";

/** Emails a one-hour reset link. Always answers the same way, so it can't be used to find out who has an account. */
export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  if (rateLimited("forgot:" + ip, 5)) return NextResponse.json({ error: "Too many requests. Try again in 15 minutes." }, { status: 429 });
  recordFail("forgot:" + ip);
  if (!mailConfigured()) return NextResponse.json({ error: "Password reset by email isn't available right now. Please message us on WhatsApp." }, { status: 503 });
  const email = String((await req.json().catch(() => ({}))).email || "").trim().toLowerCase().slice(0, 120);
  await dbConnect();
  const u = await User.findOne({ email, blocked: false });
  if (u) {
    const token = crypto.randomBytes(32).toString("hex");
    u.resetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
    u.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
    await u.save();
    const site = (process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).replace(/\/$/, "");
    await sendMail({ to: u.email, toName: u.name, ...resetPasswordEmail(u.name, `${site}/reset-password?token=${token}`) });
  }
  return NextResponse.json({ ok: true });
}
