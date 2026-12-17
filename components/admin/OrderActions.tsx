"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/catalog";

export default function OrderActions({ id, status, email }: { id: string; status: string; email?: string }) {
  const [notify, setNotify] = useState(true);
  const [s, setS] = useState(status);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const save = async () => {
    setBusy(true);
    const r = await fetch(`/api/admin/orders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: s, note, notify }) });
    setBusy(false);
    if (!r.ok) return alert((await r.json()).error);
    setNote(""); router.refresh();
  };
  return (
    <div className="card p-5 space-y-3">
      <p className="font-semibold">Update status</p>
      <select className="input" value={s} onChange={(e) => setS(e.target.value)}>{ORDER_STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}</select>
      <input className="input" placeholder="Note (e.g. TCS tracking no.)" value={note} onChange={(e) => setNote(e.target.value)} />
      {email && s !== status && (
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email the customer ({email})</label>
      )}
      <p className="text-xs text-muted -mt-1">The note is included in the customer&apos;s email (e.g. courier + tracking number).</p>
      <button onClick={save} disabled={busy} className="btn btn-dark w-full !h-11">Save</button>
      {status === "payment_review" && <button onClick={() => { setS("confirmed"); }} className="text-xs underline">Payment received → confirm order</button>}
    </div>
  );
}
