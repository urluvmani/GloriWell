"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Loader2 } from "lucide-react";

export default function PaymentProof({ number, accessKey }: { number: string; accessKey: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const router = useRouter();
  const send = async () => {
    if (!file && !ref) { setErr("Please add a screenshot or transaction ID"); return; }
    setBusy(true); setErr("");
    const fd = new FormData();
    fd.set("key", accessKey); fd.set("ref", ref);
    if (file) fd.set("file", file);
    const r = await fetch(`/api/orders/${number}/proof`, { method: "POST", body: fd });
    if (!r.ok) { setErr((await r.json()).error || "Upload failed"); setBusy(false); return; }
    router.refresh();
  };
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-3 border border-dashed border-sand rounded-xl p-4 cursor-pointer hover:border-ink transition">
        <Upload size={18} className="text-gold" />
        <span className="text-sm">{file ? file.name : "Upload payment screenshot"}</span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </label>
      <input className="input" placeholder="Transaction ID (optional)" value={ref} onChange={(e) => setRef(e.target.value)} />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button onClick={send} disabled={busy} className="btn btn-dark w-full">{busy && <Loader2 className="animate-spin" size={16} />} Send payment proof</button>
    </div>
  );
}
