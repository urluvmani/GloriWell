"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function ResetForm({ token }: { token: string }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const router = useRouter();
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (pw !== pw2) return setErr("The two passwords don't match.");
    setBusy(true);
    const r = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password: pw }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setBusy(false); return setErr(j.error || "Something went wrong."); }
    router.replace(j.redirect || "/account"); router.refresh();
  };
  return (
    <div className="mx-auto max-w-md px-5 py-14 sm:py-20">
      <h1 className="font-display text-5xl text-center mb-8">New password</h1>
      {!token ? (
        <p className="card p-8 text-center">This link is incomplete. <Link href="/forgot-password" className="underline">Ask for a new one</Link>.</p>
      ) : (
        <form onSubmit={go} className="card p-6 sm:p-8 space-y-4">
          <div><label className="label">New password</label><input className="input" type="password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></div>
          <div><label className="label">Type it again</label><input className="input" type="password" minLength={8} required value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></div>
          {err && <p className="text-sm text-red-600">{err} {err.includes("new one") && <Link href="/forgot-password" className="underline">Get a new link</Link>}</p>}
          <button className="btn btn-dark w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" size={16} />}Save &amp; log in</button>
        </form>
      )}
    </div>
  );
}
