import Link from "next/link";
import { dbConnect } from "@/lib/db";
import { Order, Event, Product, Review } from "@/lib/models";
import { formatPKR, STATUS_LABEL } from "@/lib/catalog";
import { getSettingsDoc } from "@/lib/settings";

export default async function Dashboard() {
  await dbConnect();
  const since = new Date(); since.setHours(0, 0, 0, 0);
  const week = new Date(Date.now() - 7 * 864e5);
  const [today, weekOrders, pending, review, adVisitorsToday, visitorsToday, recent, lowStock, s, newReviews] = await Promise.all([
    Order.find({ createdAt: { $gte: since }, status: { $ne: "cancelled" } }).lean(),
    Order.find({ createdAt: { $gte: week }, status: { $ne: "cancelled" } }).lean(),
    Order.countDocuments({ status: "pending" }),
    Order.countDocuments({ status: "payment_review" }),
    Event.distinct("visitorId", { createdAt: { $gte: since }, fromAd: true }),
    Event.distinct("visitorId", { createdAt: { $gte: since } }),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    Product.find({ stock: { $lte: 3 } }).limit(6).lean(),
    getSettingsDoc(),
    Review.countDocuments({ approved: { $ne: true } }),
  ]);
  const sum = (a: any[]) => a.reduce((x, o) => x + (o.total || 0), 0);
  const adOrders = weekOrders.filter((o: any) => o.source?.fromAd);
  const cards = [
    ["Today's sales", formatPKR(sum(today)), `${today.length} orders`],
    ["Last 7 days", formatPKR(sum(weekOrders)), `${weekOrders.length} orders`],
    ["Need action", String(pending + review), `${review} payment proofs to check`],
    ["Visitors today", String(visitorsToday.length), `${adVisitorsToday.length} from Meta ads`],
    ["Ad orders (7d)", formatPKR(sum(adOrders)), `${adOrders.length} orders from ads`],
  ];
  return (
    <div className="space-y-8">
      <h1 className="font-display text-4xl">Dashboard</h1>
      {!s.metaPixelId && <Link href="/admin/settings" className="block card p-4 text-sm border-l-4 !border-l-gold">Meta Pixel is not connected yet — add your Pixel ID in <b>Settings</b> to track ad visitors.</Link>}
      {newReviews > 0 && <Link href="/admin/reviews" className="block card p-4 text-sm border-l-4 !border-l-gold"><b>{newReviews} new review{newReviews === 1 ? "" : "s"}</b> waiting for your approval.</Link>}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
        {cards.map(([t, v, s2]) => (
          <div key={t} className="card p-5"><p className="text-xs text-muted uppercase tracking-wider">{t}</p><p className="text-2xl font-semibold mt-2">{v}</p><p className="text-xs text-muted mt-1">{s2}</p></div>
        ))}
      </div>
      <div className="grid xl:grid-cols-[2fr_1fr] gap-6">
        <div className="card p-5">
          <div className="flex justify-between mb-4"><p className="font-semibold">Recent orders</p><Link href="/admin/orders" className="text-sm underline">All</Link></div>
          <div className="divide-y divide-cream-2">
            {recent.map((o: any) => (
              <Link key={String(o._id)} href={`/admin/orders/${o._id}`} className="flex items-center justify-between py-3 text-sm hover:bg-cream/50 -mx-2 px-2 rounded-lg">
                <div><p className="font-medium">{o.number} · {o.customer?.name}</p><p className="text-xs text-muted">{o.customer?.city} · {o.paymentMethod.toUpperCase()} {o.source?.fromAd && <span className="ml-1 text-lilac font-semibold">· Ad</span>}</p></div>
                <div className="text-right"><p className="font-semibold">{formatPKR(o.total)}</p><p className="text-xs text-muted">{STATUS_LABEL[o.status]}</p></div>
              </Link>
            ))}
            {!recent.length && <p className="text-sm text-muted py-6 text-center">No orders yet</p>}
          </div>
        </div>
        <div className="card p-5">
          <p className="font-semibold mb-4">Low stock</p>
          {lowStock.map((p: any) => <Link key={String(p._id)} href={`/admin/products/${p._id}`} className="flex justify-between text-sm py-2"><span className="truncate">{p.title}</span><span className="text-red-600 font-semibold">{p.stock}</span></Link>)}
          {!lowStock.length && <p className="text-sm text-muted">All good ✨</p>}
        </div>
      </div>
    </div>
  );
}
