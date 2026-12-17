import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AuthForm from "@/components/store/AuthForm";

export const metadata = { title: "Log in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const { next, mode } = await searchParams;
  const s = await getSession();
  if (s) redirect(s.role === "admin" ? "/admin" : "/account");
  // only allow same-site relative redirects
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "";
  return <AuthForm next={safeNext} initialMode={mode === "signup" ? "signup" : "login"} />;
}
