"use client";
import { useEffect, useState } from "react";
import { KeyRound, Loader2, Search, Shield, ShieldOff, Ban, CircleCheck, UserPlus, X } from "lucide-react";
import { formatPKR } from "@/lib/catalog";

type U = { _id: string; name: string; email: string; phone?: string; role: "admin" | "customer"; blocked: boolean; createdAt: string; lastLoginAt?: string; orders: number; spent: number };

export default function Customers() {
  const [list, setList] = useState<U[] | null>(null);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", email: "", password: "", role: "admin" });
  const [busy, setBusy] = useState(false);

  const load = () => fetch(`/api/admin/users?q=${encodeURIComponent(q)}&role=${role}`).then((r) => r.json()).then(setList);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [q, role]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = async (id: string, body: object, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    const r = await fetch(`/api/admin/users/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) return alert((await r.json()).error);
    load();
  };
  const resetPw = (u: U) => {
    const pw = prompt(`New password for ${u.email} (at least 8 characters). Share it with them privately.`);
    if (pw) patch(u._id, { password: pw });
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const r = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    setBusy(false);
    if (!r.ok) return alert((await r.json()).error);
    setF({ name: "", email: "", password: "", role: "admin" }); setAdding(false); load();
  };

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between gap-3 mb-6">
        <h1 className="font-display text-4xl">Customers</h1>
        <button onClick={() => setAdding(!adding)} className="btn btn-dark !h-10 !px-4 text-sm">{adding ? <X size={15} /> : <UserPlus size={15} />}{adding ? "Close" : "Add account"}</button>
      </div>

      {adding && (
        <form onSubmit={add} className="card p-5 grid sm:grid-cols-2 gap-3 mb-6">
          <input className="input" placeholder="Name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className="input" type="email" placeholder="Email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input className="input" type="text" placeholder="Password (min 8)" required minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" />
          <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="admin">Admin (full dashboard access)</option><option value="customer">Customer</option></select>
          <button className="btn btn-dark sm:col-span-2" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />}Create account</button>
        </form>
      )}

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !pl-10" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input !w-auto" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Everyone</option><option value="customer">Customers</option><option value="admin">Admins</option>
        </select>
      </div>

      <div className="card divide-y divide-cream-2">
        {list === null && <p className="p-8 text-center text-muted text-sm"><Loader2 className="inline animate-spin" size={16} /></p>}
        {list?.map((u) => (
          <div key={u._id} className="p-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <div className="flex-1 min-w-[200px]">
              <p className="font-semibold flex items-center gap-2">
                {u.name}
                {u.role === "admin" && <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-gold-soft text-gold">Admin</span>}
                {u.blocked && <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-50 text-red-600">Blocked</span>}
              </p>
              <p className="text-xs text-muted">{u.email}{u.phone ? ` · ${u.phone}` : ""} · joined {new Date(u.createdAt).toLocaleDateString("en-PK")}</p>
            </div>
            <div className="text-right w-28"><p className="font-semibold">{formatPKR(u.spent)}</p><p className="text-xs text-muted">{u.orders} order{u.orders === 1 ? "" : "s"}</p></div>
            <div className="flex gap-1">
              {u.role === "admin"
                ? <button title="Remove admin access" onClick={() => patch(u._id, { role: "customer" }, `Remove admin access from ${u.email}?`)} className="p-2 rounded-lg hover:bg-cream-2"><ShieldOff size={16} /></button>
                : <button title="Make admin" onClick={() => patch(u._id, { role: "admin" }, `Give ${u.email} full admin access (orders, products, settings)?`)} className="p-2 rounded-lg hover:bg-cream-2"><Shield size={16} /></button>}
              <button title="Set a new password" onClick={() => resetPw(u)} className="p-2 rounded-lg hover:bg-cream-2"><KeyRound size={16} /></button>
              {u.blocked
                ? <button title="Unblock" onClick={() => patch(u._id, { blocked: false })} className="p-2 rounded-lg hover:bg-cream-2 text-green-700"><CircleCheck size={16} /></button>
                : <button title="Block (can't log in)" onClick={() => patch(u._id, { blocked: true }, `Block ${u.email}? They won't be able to log in.`)} className="p-2 rounded-lg hover:bg-cream-2 text-red-600"><Ban size={16} /></button>}
            </div>
          </div>
        ))}
        {list && !list.length && <p className="p-8 text-center text-muted text-sm">No accounts found</p>}
      </div>
      <p className="text-xs text-muted mt-3">Guests who order without an account still appear under Orders. When they sign up with the same email, their old orders are linked to the account.</p>
    </div>
  );
}
