"use client";
import { useState } from "react";
import { Check, Loader2, Star } from "lucide-react";
import type { Review, ReviewSummary } from "@/lib/serialize";
import { REVIEW_LIMITS, checkReview } from "@/lib/review-input";
import Stars from "./Stars";

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
// fixed locale and time zone, so server and browser print the same date
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });

export default function Reviews({ productId, initial, initialMore, initialSummary: sum }: { productId: string; initial: Review[]; initialMore: boolean; initialSummary: ReviewSummary }) {
  const [list, setList] = useState(initial);
  const [more, setMore] = useState(initialMore);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const c = checkReview({ name, rating, text });
    if ("error" in c) return setMsg({ ok: false, t: c.error });
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, ...c.data, fax_ext: trap }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setMsg({ ok: false, t: j.error || "Could not send your review. Please try again." });
      setName(""); setRating(0); setHover(0); setText("");
      setMsg({ ok: true, t: "Thank you! We received your review. It will show here once we approve it." });
    } catch {
      setMsg({ ok: false, t: "No connection. Please check your internet and try again." });
    } finally {
      setBusy(false);
    }
  };

  const loadMore = async () => {
    setLoading(true); setLoadErr("");
    try {
      const r = await fetch(`/api/reviews?productId=${productId}&before=${list[list.length - 1]._id}`);
      if (!r.ok) throw new Error();
      const j = await r.json();
      setList((l) => [...l, ...j.items]); setMore(j.more);
    } catch {
      setLoadErr("Could not load more reviews. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const shown = hover || rating;
  return (
    <section id="reviews" className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 scroll-mt-16">
      <h2 className="font-display text-4xl">Customer <span className="italic">reviews</span></h2>
      {sum.count > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <span className="font-display text-5xl leading-none">{sum.average.toFixed(1)}</span>
          <div><Stars value={sum.average} size={18} /><p className="text-xs text-muted">Based on {sum.count} review{sum.count === 1 ? "" : "s"}</p></div>
        </div>
      )}

      <div className="mt-8 grid lg:grid-cols-[1fr_1.4fr] gap-8 lg:gap-14">
        <form onSubmit={submit} noValidate className="card p-5 sm:p-6 space-y-4 self-start min-w-0">
          <h3 className="font-semibold">Write a review</h3>
          <fieldset>
            <legend className="label">Your rating</legend>
            <div className="flex items-center" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} onMouseEnter={() => setHover(n)} className="p-1.5 first:pl-0 cursor-pointer rounded-lg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lilac">
                  <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} star${n === 1 ? "" : "s"}`} />
                  <Star size={28} fill="currentColor" strokeWidth={0} className={`transition-colors ${n <= shown ? "text-gold" : "text-sand"}`} />
                </label>
              ))}
              <span className="ml-2 text-sm text-muted">{WORDS[shown]}</span>
            </div>
          </fieldset>
          <div><label className="label" htmlFor="review-name">Your name</label><input id="review-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={REVIEW_LIMITS.name} autoComplete="name" /></div>
          <div>
            <label className="label" htmlFor="review-text">Your review</label>
            <textarea id="review-text" className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={REVIEW_LIMITS.text} placeholder="How does it look and feel?" />
            <p className="text-xs text-muted text-right">{text.length}/{REVIEW_LIMITS.text}</p>
          </div>
          {/* spam trap: hidden from people, bots fill it in */}
          <div className="hidden" aria-hidden="true"><input name="fax_ext" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></div>
          <div aria-live="polite">{msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.ok && <Check size={14} className="inline mr-1" />}{msg.t}</p>}</div>
          <button className="btn btn-dark w-full" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />}Send review</button>
          <p className="text-xs text-muted text-center">No account needed. Your name and review will be public once approved.</p>
        </form>

        <div className="min-w-0">
          {list.length === 0 && (
            <div className="card p-8 text-center"><p className="font-display text-2xl">No reviews yet</p><p className="mt-1 text-sm text-muted">Be the first to share what you think of this piece.</p></div>
          )}
          <ul className="divide-y divide-cream-2">
            {list.map((r) => (
              <li key={r._id} className="py-5 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <p dir="auto" className="font-semibold text-sm min-w-0 wrap-anywhere">{r.name}</p>
                  <time dateTime={r.createdAt} className="text-xs text-muted shrink-0 mt-0.5">{day(r.createdAt)}</time>
                </div>
                <Stars value={r.rating} size={14} />
                <p dir="auto" className="mt-1.5 text-sm text-ink-2 leading-relaxed whitespace-pre-line wrap-anywhere">{r.text}</p>
              </li>
            ))}
          </ul>
          {loadErr && <p className="mt-3 text-sm text-red-600">{loadErr}</p>}
          {more && <button onClick={loadMore} disabled={loading} className="btn btn-light mt-4">{loading && <Loader2 size={15} className="animate-spin" />}Show more reviews</button>}
        </div>
      </div>
    </section>
  );
}
