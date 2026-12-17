"use client";
import { useState } from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    setBusy(false);
    if (!r.ok) return setErr((await r.json().catch(() => ({}))).error || "Something went wrong.");
    setSent(true);
  };
  return (
    <div className="mx-auto max-w-md px-5 py-14 sm:py-20">
      <h1 className="font-display text-5xl text-center mb-2">Forgot password</h1>
      {sent ? (
        <div className="card p-8 text-center mt-8">
          <MailCheck className="mx-auto text-gold mb-3" size={32} />
          <p>If an account exists for <b>{email}</b>, we&apos;ve sent a link to reset your password. It works for 1 hour — check your spam folder too.</p>
          <Link href="/login" className="btn btn-dark mt-6">Back to log in</Link>
        </div>
      ) : (
        <form onSubmit={go} className="card p-6 sm:p-8 space-y-4 mt-8">
          <p className="text-sm text-muted">Enter the email you signed up with and we&apos;ll send you a reset link.</p>
          <div><label className="label">Email</label><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className="btn btn-dark w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" size={16} />}Send reset link</button>
          <p className="text-center text-sm"><Link href="/login" className="underline underline-offset-4">Back to log in</Link></p>
        </form>
      )}
    </div>
  );
}
