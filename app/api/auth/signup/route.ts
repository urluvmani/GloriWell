import { NextRequest, NextResponse, after } from "next/server";
import { dbConnect } from "@/lib/db";
import { Order, User } from "@/lib/models";
import { createSession, hashPassword, rateLimited, recordFail } from "@/lib/auth";
import { sendMail } from "@/lib/mail";
import { welcomeEmail } from "@/lib/emails";

export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  if (rateLimited("signup:" + ip, 10)) return NextResponse.json({ error: "Too many sign-ups from this network. Try again later." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim().slice(0, 80);
  const email = String(b.email || "").trim().toLowerCase().slice(0, 120);
  const phone = String(b.phone || "").replace(/[\s-]/g, "").slice(0, 20);
  const password = String(b.password || "");
  if (!name) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  if (phone && !/^(\+?92|0)?3\d{9}$/.test(phone)) return NextResponse.json({ error: "Please enter a valid mobile number (03XX XXXXXXX)." }, { status: 400 });
  if (password.length < 8 || password.length > 200) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });

  await dbConnect();
  if (await User.exists({ email })) return NextResponse.json({ error: "An account with this email already exists. Please log in." }, { status: 409 });
  recordFail("signup:" + ip);
  // public sign-up always makes a customer; only an admin can make another admin
  const u = await User.create({ name, email, phone, passwordHash: hashPassword(password), role: "customer", lastLoginAt: new Date() });
  // link earlier guest orders placed with the same email
  await Order.updateMany({ "customer.email": email, userId: { $exists: false } }, { $set: { userId: u._id } });
  await createSession(u);
  after(() => sendMail({ to: email, toName: name, ...welcomeEmail(name) }).then(() => {}));
  return NextResponse.json({ ok: true, role: "customer", redirect: "/account" });
}
