import { notFound } from "next/navigation";
import Link from "next/link";
import { dbConnect } from "@/lib/db";
import { Order, Event } from "@/lib/models";
import { formatPKR, STATUS_LABEL } from "@/lib/catalog";
import OrderActions from "@/components/admin/OrderActions";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  await dbConnect();
  const o: any = await Order.findById(id).lean();
  if (!o) notFound();
  const journey: any[] = o.visitorId ? await Event.find({ visitorId: o.visitorId, createdAt: { $lte: new Date(new Date(o.createdAt).getTime() + 60000) } }).sort({ createdAt: -1 }).limit(40).lean() : [];
  const wa = o.customer.phone.replace(/\D/g, "").replace(/^0/, "92");
  return (
    <div className="max-w-5xl">
      <Link href="/admin/orders" className="text-sm text-muted">← Orders</Link>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div><h1 className="font-display text-4xl">{o.number}</h1><p className="text-sm text-muted">{new Date(o.createdAt).toLocaleString("en-PK")} · {STATUS_LABEL[o.status]}</p></div>
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Assalam o Alaikum ${o.customer.name}! Your GloriWell order ${o.number} (Rs ${o.total}) — `)}`} target="_blank" className="btn btn-light !h-10 !text-xs">WhatsApp customer</a>
      </div>
      <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="space-y-6">
          <div className="card p-5">
            {o.items.map((i: any, k: number) => (
              <div key={k} className="flex gap-3 items-center py-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image && <img src={i.image} alt="" className="w-12 h-14 object-cover rounded-lg" />}
                <div className="flex-1 text-sm"><p className="font-medium">{i.title}</p><p className="text-xs text-muted">{i.variant} × {i.qty}</p></div>
                <span className="text-sm">{formatPKR(i.price * i.qty)}</span>
              </div>
            ))}
            <div className="border-t border-cream-2 mt-3 pt-3 text-sm space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatPKR(o.subtotal)}</span></div>
              {o.discount > 0 && <div className="flex justify-between"><span>Discount {o.discountCode}</span><span>−{formatPKR(o.discount)}</span></div>}
              <div className="flex justify-between"><span>Delivery</span><span>{formatPKR(o.shipping)}</span></div>
              <div className="flex justify-between font-semibold text-base"><span>Total</span><span>{formatPKR(o.total)}</span></div>
            </div>
          </div>
          <div className="card p-5 text-sm space-y-1">
            <p className="font-semibold mb-2">Customer</p>
            <p>{o.customer.name}</p><p>{o.customer.phone}</p>{o.customer.email && <p>{o.customer.email}</p>}
            <p>{o.customer.address}, {o.customer.city}</p>{o.customer.notes && <p className="text-muted">Note: {o.customer.notes}</p>}
          </div>
          <div className="card p-5 text-sm">
            <p className="font-semibold mb-2">Payment — {o.paymentMethod.toUpperCase()}</p>
            {o.paymentRef && <p>Transaction ID: <b>{o.paymentRef}</b></p>}
            {o.paymentProof ? <a href={o.paymentProof} target="_blank">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={o.paymentProof} alt="Payment proof" className="mt-3 max-h-96 rounded-xl border border-cream-2" /></a> : <p className="text-muted">{o.paymentMethod === "cod" ? "Cash on delivery" : "No payment proof yet"}</p>}
          </div>
          <div className="card p-5 text-sm">
            <p className="font-semibold mb-1">Where this customer came from</p>
            <p className="mb-3">{o.source?.fromAd ? <span className="text-lilac font-semibold">Meta (Facebook/Instagram) ad</span> : o.source?.utm_source || "Direct / organic"}
              {o.source?.utm_campaign && <> · campaign <b>{o.source.utm_campaign}</b></>}{o.source?.utm_content && <> · ad <b>{o.source.utm_content}</b></>}</p>
            {journey.length > 0 && <>
              <p className="text-xs text-muted mb-2">Their actions before ordering:</p>
              <ol className="space-y-1 text-xs">{journey.map((e) => <li key={String(e._id)} className="flex gap-3"><span className="text-muted w-32 shrink-0">{new Date(e.createdAt).toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" })}</span><b className="w-28 shrink-0">{e.name}</b><span className="truncate text-muted">{e.data?.content_name || e.path}</span></li>)}</ol>
            </>}
          </div>
        </div>
        <div className="space-y-6 lg:sticky lg:top-6">
          <OrderActions id={id} status={o.status} email={o.customer?.email} />
          <div className="card p-5 text-sm">
            <p className="font-semibold mb-3">Timeline</p>
            <ol className="space-y-2">{[...o.timeline].reverse().map((t: any, k: number) => <li key={k}><b>{STATUS_LABEL[t.status] || t.status}</b> <span className="text-xs text-muted">{new Date(t.at).toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" })}</span>{t.note && <p className="text-xs text-ink-2">{t.note}</p>}</li>)}</ol>
          </div>
        </div>
      </div>
    </div>
  );
}
