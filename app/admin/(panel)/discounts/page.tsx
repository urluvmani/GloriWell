"use client";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

type D = { _id: string; code: string; type: string; value: number; minOrder: number; uses: number; maxUses: number; active: boolean; expiresAt?: string };

export default function Discounts() {
  const [list, setList] = useState<D[]>([]);
  const [f, setF] = useState({ code: "", type: "percent", value: "", minOrder: "", maxUses: "", expiresAt: "" });
  const load = () => fetch("/api/admin/discounts").then((r) => r.json()).then(setList);
  useEffect(() => { load(); }, []);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/admin/discounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    if (!r.ok) return alert((await r.json()).error);
    setF({ code: "", type: "percent", value: "", minOrder: "", maxUses: "", expiresAt: "" }); load();
  };
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl mb-6">Discount codes</h1>
      <form onSubmit={add} className="card p-5 grid sm:grid-cols-3 gap-3 mb-6">
        <input className="input" placeholder="CODE e.g. EID20" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} required />
        <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="percent">% off</option><option value="fixed">Rs off</option></select>
        <input className="input" type="number" placeholder="Value" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} required />
        <input className="input" type="number" placeholder="Min order (Rs)" value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: e.target.value })} />
        <input className="input" type="number" placeholder="Max uses (0 = unlimited)" value={f.maxUses} onChange={(e) => setF({ ...f, maxUses: e.target.value })} />
        <input className="input" type="date" value={f.expiresAt} onChange={(e) => setF({ ...f, expiresAt: e.target.value })} />
        <button className="btn btn-dark sm:col-span-3">Create code</button>
      </form>
      <div className="card divide-y divide-cream-2">
        {list.map((d) => (
          <div key={d._id} className="flex items-center gap-4 p-4 text-sm">
            <b className="font-mono w-28">{d.code}</b>
            <span className="flex-1">{d.type === "percent" ? `${d.value}% off` : `Rs ${d.value} off`}{d.minOrder ? ` · min Rs ${d.minOrder}` : ""} · used {d.uses}{d.maxUses ? `/${d.maxUses}` : ""}{d.expiresAt ? ` · till ${new Date(d.expiresAt).toLocaleDateString()}` : ""}</span>
            <label className="flex items-center gap-2"><input type="checkbox" checked={d.active} onChange={async (e) => { await fetch(`/api/admin/discounts/${d._id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: e.target.checked }) }); load(); }} />Active</label>
            <button onClick={async () => { if (confirm("Delete?")) { await fetch(`/api/admin/discounts/${d._id}`, { method: "DELETE" }); load(); } }}><Trash2 size={15} /></button>
          </div>
        ))}
        {!list.length && <p className="p-8 text-center text-muted text-sm">No codes yet</p>}
      </div>
    </div>
  );
}
