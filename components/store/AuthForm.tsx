"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2 } from "lucide-react";

export default function AuthForm({ next, initialMode }: { next: string; initialMode: "login" | "signup" }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || "Something went wrong."); setBusy(false); return; }
    // admins always land on the dashboard; customers go back where they came from, or to their account
    router.replace(j.role === "admin" ? "/admin" : next || j.redirect || "/account");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-md px-5 py-14 sm:py-20">
      <h1 className="font-display text-5xl text-center mb-2">{mode === "login" ? "Welcome back" : "Create account"}</h1>
      <p className="text-center text-muted text-sm mb-8">{mode === "login" ? "Log in to see your orders and check out faster." : "Save your details and track every order in one place."}</p>

      <div className="relative grid grid-cols-2 p-1 rounded-full bg-cream-2 mb-6 text-sm font-semibold">
        {(["login", "signup"] as const).map((m) => (
          <button key={m} type="button" onClick={() => { setMode(m); setErr(""); }} className={`relative z-10 h-10 rounded-full transition-colors ${mode === m ? "text-cream" : "text-ink"}`}>
            {mode === m && <motion.span layoutId="authpill" className="absolute inset-0 -z-10 bg-ink rounded-full" />}
            {m === "login" ? "Log in" : "Sign up"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="card p-6 sm:p-8 space-y-4">
        {mode === "signup" && (
          <div><label className="label">Full name</label><input className="input" required value={f.name} onChange={set("name")} autoComplete="name" /></div>
        )}
        <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={set("email")} autoComplete="email" /></div>
        {mode === "signup" && (
          <div><label className="label">Mobile number (optional)</label><input className="input" inputMode="tel" placeholder="03XX XXXXXXX" value={f.phone} onChange={set("phone")} autoComplete="tel" /></div>
        )}
        <div>
          <label className="label">Password</label>
          <div className="relative">
            <input className="input pr-11" type={show ? "text" : "password"} required minLength={mode === "signup" ? 8 : undefined} value={f.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
          {mode === "signup" && <p className="text-xs text-muted mt-1">At least 8 characters.</p>}
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn btn-dark w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" size={16} />}{mode === "login" ? "Log in" : "Create account"}</button>
        {mode === "login" && <p className="text-sm text-center"><Link href="/forgot-password" className="underline underline-offset-4 text-ink-2">Forgot password?</Link></p>}
      </form>
      <p className="text-center text-sm text-muted mt-6">You can also check out as a guest — no account needed.</p>
    </div>
  );
}
