"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, LogOut } from "lucide-react";

type U = { name: string; email: string; phone: string; address: string; city: string };

export default function AccountForm({ user }: { user: U }) {
  const [f, setF] = useState({ ...user, currentPassword: "", newPassword: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const router = useRouter();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, t: j.error || "Could not save." });
    setF({ ...f, currentPassword: "", newPassword: "" });
    setMsg({ ok: true, t: "Saved" });
    router.refresh();
  };
  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/"); router.refresh(); };

  return (
    <section className="space-y-4">
      <form onSubmit={save} className="card p-5 space-y-3">
        <h2 className="font-semibold">My details</h2>
        <p className="text-xs text-muted">Used to fill in checkout for you.</p>
        <div><label className="label">Name</label><input className="input" value={f.name} onChange={set("name")} /></div>
        <div><label className="label">Email</label><input className="input opacity-70" value={f.email} disabled /></div>
        <div><label className="label">Mobile number</label><input className="input" inputMode="tel" placeholder="03XX XXXXXXX" value={f.phone} onChange={set("phone")} /></div>
        <div><label className="label">City</label><input className="input" value={f.city} onChange={set("city")} /></div>
        <div><label className="label">Address</label><input className="input" value={f.address} onChange={set("address")} /></div>
        <details className="pt-1">
          <summary className="text-sm cursor-pointer">Change password</summary>
          <div className="space-y-3 mt-3">
            <div><label className="label">Current password</label><input className="input" type="password" value={f.currentPassword} onChange={set("currentPassword")} autoComplete="current-password" /></div>
            <div><label className="label">New password</label><input className="input" type="password" minLength={8} value={f.newPassword} onChange={set("newPassword")} autoComplete="new-password" /></div>
          </div>
        </details>
        {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.ok && <Check size={14} className="inline mr-1" />}{msg.t}</p>}
        <button className="btn btn-dark w-full !h-11" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />}Save</button>
      </form>
      <button onClick={logout} className="w-full flex items-center justify-center gap-2 h-11 rounded-full border border-sand text-sm hover:border-ink"><LogOut size={15} /> Log out</button>
    </section>
  );
}
