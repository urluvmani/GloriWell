import Link from "next/link";
import { dbConnect } from "@/lib/db";
import { Order } from "@/lib/models";
import { formatPKR, ORDER_STATUSES, STATUS_LABEL } from "@/lib/catalog";

const COLORS: Record<string, string> = { pending: "bg-amber-100 text-amber-800", payment_review: "bg-purple-100 text-purple-800", confirmed: "bg-blue-100 text-blue-800", shipped: "bg-sky-100 text-sky-800", delivered: "bg-green-100 text-green-800", cancelled: "bg-gray-200 text-gray-600" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; ad?: string }> }) {
  const sp = await searchParams;
  await dbConnect();
  const q: Record<string, unknown> = {};
  if (sp.status) q.status = sp.status;
  if (sp.ad) q["source.fromAd"] = true;
  if (sp.q) { const rx = new RegExp(sp.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); q.$or = [{ number: rx }, { "customer.name": rx }, { "customer.phone": rx }, { "customer.city": rx }]; }
  const orders: any[] = await Order.find(q).sort({ createdAt: -1 }).limit(300).lean();
  const tab = (label: string, params: string, on: boolean) => <Link href={`/admin/orders${params}`} className={`shrink-0 px-3 py-1.5 rounded-full text-xs border ${on ? "bg-ink text-cream border-ink" : "border-sand"}`}>{label}</Link>;
  return (
    <div>
      <h1 className="font-display text-4xl mb-5">Orders</h1>
      <form className="mb-4"><input name="q" defaultValue={sp.q} placeholder="Search number, name, phone, city…" className="input !h-11 max-w-md" /></form>
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-5">
        {tab("All", "", !sp.status && !sp.ad)}
        {ORDER_STATUSES.map((s) => tab(STATUS_LABEL[s], `?status=${s}`, sp.status === s))}
        {tab("From Meta ads", "?ad=1", !!sp.ad)}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead><tr className="text-left text-xs text-muted uppercase tracking-wider"><th className="p-3">Order</th><th>Customer</th><th>Payment</th><th>Status</th><th>Source</th><th className="text-right p-3">Total</th></tr></thead>
          <tbody className="divide-y divide-cream-2">
            {orders.map((o) => (
              <tr key={String(o._id)} className="hover:bg-cream/40">
                <td className="p-3"><Link href={`/admin/orders/${o._id}`} className="font-semibold underline-offset-4 hover:underline">{o.number}</Link><p className="text-xs text-muted">{new Date(o.createdAt).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p></td>
                <td><p>{o.customer?.name}</p><p className="text-xs text-muted">{o.customer?.phone} · {o.customer?.city}</p></td>
                <td className="uppercase text-xs">{o.paymentMethod}{o.paymentProof && " 📎"}</td>
                <td><span className={`text-[11px] font-semibold px-2 py-1 rounded-full ${COLORS[o.status]}`}>{STATUS_LABEL[o.status]}</span></td>
                <td className="text-xs">{o.source?.fromAd ? <span className="text-lilac font-semibold">Meta ad{o.source.utm_campaign ? ` · ${o.source.utm_campaign}` : ""}</span> : o.source?.utm_source || "Direct"}</td>
                <td className="text-right p-3 font-semibold">{formatPKR(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && <p className="p-10 text-center text-muted">No orders</p>}
      </div>
    </div>
  );
}
