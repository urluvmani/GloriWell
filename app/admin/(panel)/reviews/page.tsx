"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, EyeOff, Loader2, Trash2 } from "lucide-react";
import CatalogTabs from "@/components/admin/CatalogTabs";
import Stars from "@/components/store/Stars";
import type { Review } from "@/lib/serialize";

type Row = Review & { product: { title: string; slug: string } | null };
type Show = "pending" | "published";

export default function ReviewsAdmin() {
  const [list, setList] = useState<Row[] | null>(null);
  const [show, setShow] = useState<Show>("pending");
  const [pending, setPending] = useState(0);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = async (before = "", stale = () => false) => {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/admin/reviews?show=${show}${before ? `&before=${before}` : ""}`);
      const j = await r.json();
      if (stale()) return;
      if (!r.ok) throw new Error(j.error);
      setList((l) => (before && l ? [...l, ...j.items] : j.items)); setMore(j.more); setPending(j.pending);
    } catch (e) {
      if (!stale()) setErr((e as Error).message || "Could not load reviews");
    } finally {
      if (!stale()) setBusy(false);
    }
  };
  useEffect(() => {
    let old = false; // true once the other tab is opened
    setList(null); setMore(false);
    load("", () => old);
    return () => { old = true; };
  }, [show]); // eslint-disable-line react-hooks/exhaustive-deps

  const gone = (r: Row, pendingBy: number) => { setList((l) => l && l.filter((x) => x._id !== r._id)); setPending((n) => Math.max(0, n + pendingBy)); };
  const setApproved = async (r: Row, approved: boolean) => {
    const res = await fetch(`/api/admin/reviews/${r._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ approved }) }).catch(() => null);
    if (!res?.ok) return alert("Could not update the review. Please try again.");
    gone(r, approved ? -1 : 1);
  };

  const remove = async (r: Row) => {
    if (!confirm(`Delete the review by ${r.name}? This can't be undone.`)) return;
    const res = await fetch(`/api/admin/reviews/${r._id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return alert("Could not delete the review. Please try again.");
    gone(r, show === "pending" ? -1 : 0);
  };

  return (
    <div className="max-w-4xl">
      <CatalogTabs active="reviews" />
      <h1 className="font-display text-4xl mb-2">Reviews</h1>
      <p className="text-sm text-muted mb-5">Anyone can send a review. It shows on the product page only after you approve it.</p>
      <div className="flex gap-2 mb-4">
        {(["pending", "published"] as Show[]).map((s) => (
          <button key={s} onClick={() => setShow(s)} aria-pressed={show === s} className={`px-4 py-1.5 rounded-full text-sm border transition ${show === s ? "border-ink font-semibold" : "border-sand text-ink-2 hover:border-ink"}`}>
            {s === "pending" ? `Waiting${pending ? ` (${pending})` : ""}` : "Published"}
          </button>
        ))}
      </div>
      {err && <p className="text-sm text-red-600 mb-4">{err}</p>}
      <div className="card divide-y divide-cream-2">
        {!list && !err && <p className="p-8 text-center text-muted"><Loader2 className="inline animate-spin" size={16} /></p>}
        {list?.map((r) => (
          <div key={r._id} className="p-4 flex items-start gap-3 text-sm">
            <div className="flex-1 min-w-0">
              <p className="font-semibold wrap-anywhere" dir="auto">{r.name}</p>
              <Stars value={r.rating} size={13} />
              <p className="text-xs text-muted">
                {r.product ? <Link href={`/products/${r.product.slug}`} target="_blank" className="underline">{r.product.title}</Link> : "Deleted product"} · {new Date(r.createdAt).toLocaleString("en-PK")}
              </p>
              <p className="mt-2 text-ink-2 whitespace-pre-line wrap-anywhere" dir="auto">{r.text}</p>
              {show === "pending"
                ? <button onClick={() => setApproved(r, true)} className="btn btn-dark !h-9 !px-4 !text-xs mt-3"><Check size={14} />Approve</button>
                : <button onClick={() => setApproved(r, false)} className="mt-3 inline-flex items-center gap-1.5 text-xs underline"><EyeOff size={13} />Hide from store</button>}
            </div>
            <button onClick={() => remove(r)} title="Delete review" aria-label={`Delete review by ${r.name}`} className="p-2 rounded-lg hover:bg-cream-2 text-red-600"><Trash2 size={16} /></button>
          </div>
        ))}
        {list && !list.length && <p className="p-8 text-center text-muted text-sm">{show === "pending" ? "No reviews waiting" : "No published reviews yet"}</p>}
      </div>
      {more && list && <button onClick={() => load(list[list.length - 1]._id)} disabled={busy} className="btn btn-light mt-4">{busy && <Loader2 size={15} className="animate-spin" />}Show more</button>}
    </div>
  );
}
