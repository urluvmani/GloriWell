import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import crypto from "crypto";
import { dbConnect } from "./db";
import { User } from "./models";

const COOKIE = "gw_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");

export type Session = { uid: string; role: "customer" | "admin"; name: string; email: string };

// ---- passwords (scrypt, salted) ----
export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}
export function verifyPassword(pw: string, stored: string) {
  const [, saltHex, hashHex] = stored.split("$");
  if (!saltHex || !hashHex) return false;
  const hash = crypto.scryptSync(pw, Buffer.from(saltHex, "hex"), 64);
  const want = Buffer.from(hashHex, "hex");
  return want.length === hash.length && crypto.timingSafeEqual(hash, want);
}

// ---- session cookie ----
export async function createSession(u: { _id: unknown; role: string; name: string; email: string }) {
  const token = await new SignJWT({ uid: String(u._id), role: u.role, name: u.name, email: u.email })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/** Decoded cookie (no DB hit). */
export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { uid: String(payload.uid), role: payload.role === "admin" ? "admin" : "customer", name: String(payload.name || ""), email: String(payload.email || "") };
  } catch {
    return null;
  }
}

/** Admin check against the database, so removing someone's admin role or blocking them takes effect at once. */
export async function isAdmin() {
  const s = await getSession();
  if (!s || s.role !== "admin") return false;
  await dbConnect();
  const u = await User.findById(s.uid).select("role blocked").lean<{ role: string; blocked: boolean }>();
  return !!u && u.role === "admin" && !u.blocked;
}

/**
 * First run: if there is no admin account yet, create one from ADMIN_EMAIL / ADMIN_PASSWORD in .env,
 * so the shop owner can sign in on the normal login page.
 */
export async function ensureFirstAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const pw = process.env.ADMIN_PASSWORD || "";
  if (!email || !pw) return;
  await dbConnect();
  if (await User.exists({ role: "admin" })) return;
  const existing = await User.findOne({ email });
  if (existing) { existing.role = "admin"; existing.blocked = false; await existing.save(); return; }
  await User.create({ name: "Admin", email, passwordHash: hashPassword(pw), role: "admin" });
}

// simple in-memory rate limit for login/signup
const tries = new Map<string, { n: number; t: number }>();
export function rateLimited(key: string, max = 8) {
  const t = tries.get(key);
  if (t && Date.now() - t.t > 15 * 60 * 1000) { tries.delete(key); return false; }
  return !!t && t.n >= max;
}
export function recordFail(key: string) {
  const t = tries.get(key);
  tries.set(key, { n: (t?.n || 0) + 1, t: t?.t || Date.now() });
}
export function clearFails(key: string) { tries.delete(key); }
