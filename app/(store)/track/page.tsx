"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function TrackPage() {
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const router = useRouter();
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    const r = await fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ number, phone }) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error);
    router.push(`/order/${j.number}?k=${j.key}`);
  };
  return (
    <div className="mx-auto max-w-md px-6 py-20">
      <h1 className="font-display text-5xl text-center mb-2">Track your order</h1>
      <p className="text-center text-muted text-sm mb-8">Enter your order number and the mobile number you ordered with.</p>
      <form onSubmit={go} className="space-y-4">
        <div><label className="label">Order number</label><input className="input" placeholder="GW12345678" value={number} onChange={(e) => setNumber(e.target.value)} required /></div>
        <div><label className="label">Mobile number</label><input className="input" inputMode="tel" placeholder="03XX XXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn btn-dark w-full">Track</button>
      </form>
    </div>
  );
}
