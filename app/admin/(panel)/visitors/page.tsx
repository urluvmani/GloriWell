import Link from "next/link";
import { dbConnect } from "@/lib/db";
import { Event } from "@/lib/models";

const ICON: Record<string, string> = { PageView: "👀", ViewContent: "💍", AddToCart: "🛍️", InitiateCheckout: "📝", AddPaymentInfo: "💳", Purchase: "✅", Search: "🔍", TryOn: "✨", View3D: "🧊", Contact: "💬" };

export default async function Visitors({ searchParams }: { searchParams: Promise<{ all?: string; days?: string }> }) {
  const sp = await searchParams;
  const days = Math.min(30, Number(sp.days) || 2);
  await dbConnect();
  const q: Record<string, unknown> = { createdAt: { $gte: new Date(Date.now() - days * 864e5) } };
  if (!sp.all) q.fromAd = true;
  const events: any[] = await Event.find(q).sort({ createdAt: -1 }).limit(1500).lean();
  const sessions = new Map<string, any[]>();
  for (const e of events) { const k = e.visitorId || "?"; if (!sessions.has(k)) sessions.set(k, []); sessions.get(k)!.push(e); }
  const funnel = ["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Purchase"].map((n) => [n, new Set(events.filter((e) => e.name === n).map((e) => e.visitorId)).size] as const);

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-4xl mb-2">{sp.all ? "All visitors" : "Ad visitors"}</h1>
      <p className="text-sm text-muted mb-5">Every action of people who came {sp.all ? "to the site" : "from your Facebook / Instagram ads"} — last {days} day{days > 1 ? "s" : ""}. The same events go to your Meta Pixel.</p>
      <div className="flex flex-wrap gap-2 mb-6 text-xs">
        <Link href={`/admin/visitors?days=${days}`} className={`px-3 py-1.5 rounded-full border ${!sp.all ? "bg-ink text-cream" : "border-sand"}`}>From ads</Link>
        <Link href={`/admin/visitors?all=1&days=${days}`} className={`px-3 py-1.5 rounded-full border ${sp.all ? "bg-ink text-cream" : "border-sand"}`}>Everyone</Link>
        {[1, 2, 7, 30].map((d) => <Link key={d} href={`/admin/visitors?${sp.all ? "all=1&" : ""}days=${d}`} className={`px-3 py-1.5 rounded-full border ${days === d ? "border-ink" : "border-sand"}`}>{d}d</Link>)}
      </div>
      <div className="grid grid-cols-5 gap-2 mb-8">
        {funnel.map(([n, c]) => <div key={n} className="card p-3 text-center"><p className="text-xl">{ICON[n]}</p><p className="text-lg font-semibold">{c}</p><p className="text-[10px] text-muted uppercase tracking-wider">{n.replace(/([A-Z])/g, " $1")}</p></div>)}
      </div>
      <div className="space-y-4">
        {[...sessions.entries()].slice(0, 80).map(([vid, evs]) => {
          const src = evs.find((e) => e.source)?.source || {};
          const bought = evs.some((e) => e.name === "Purchase");
          return (
            <details key={vid} className="card p-4">
              <summary className="cursor-pointer flex flex-wrap items-center gap-2 text-sm">
                <b>Visitor {vid.slice(0, 6)}</b>
                <span className="text-xs text-muted">{evs[0].device} · {evs.length} actions · last {new Date(evs[0].createdAt).toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" })}</span>
                {src.utm_campaign && <span className="text-xs bg-lilac-soft text-lilac px-2 py-0.5 rounded-full">{src.utm_campaign}</span>}
                {bought && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Bought</span>}
                <span className="ml-auto text-base">{[...new Set(evs.map((e) => ICON[e.name] || "•"))].join(" ")}</span>
              </summary>
              <ol className="mt-3 space-y-1 text-xs">
                {evs.map((e) => <li key={String(e._id)} className="flex gap-3"><span className="text-muted w-28 shrink-0">{new Date(e.createdAt).toLocaleTimeString("en-PK", { timeStyle: "short" })}</span><span className="w-36 shrink-0">{ICON[e.name]} {e.name}</span><span className="truncate text-muted">{e.data?.content_name || e.data?.search_string || e.path}{e.data?.value ? ` · Rs ${e.data.value}` : ""}</span></li>)}
              </ol>
            </details>
          );
        })}
        {!sessions.size && <div className="card p-10 text-center text-sm text-muted">No {sp.all ? "" : "ad "}visitors yet. Ad visitors are detected from the <code>fbclid</code> Meta adds to ad links, or <code>utm_source=facebook/instagram</code>.</div>}
      </div>
    </div>
  );
}
