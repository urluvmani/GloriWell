import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { dbConnect } from "@/lib/db";
import { Order } from "@/lib/models";
import { getSettings } from "@/lib/settings";
import { formatPKR, STATUS_LABEL } from "@/lib/catalog";
import PaymentProof from "@/components/store/PaymentProof";

export const metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ k?: string; new?: string }> }) {
  const { number } = await params;
  const { k, new: isNew } = await searchParams;
  await dbConnect();
  const o: any = await Order.findOne({ number }).lean();
  if (!o || !k || o.accessKey !== k) notFound();
  const s = await getSettings();
  const manual = ["easypaisa", "jazzcash", "bank"].includes(o.paymentMethod);
  const acc: any = (s.payments as any)[o.paymentMethod];
  const steps = ["pending", "confirmed", "shipped", "delivered"];
  const cur = o.status === "payment_review" ? 0 : steps.indexOf(o.status);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
      <div className="text-center mb-10">
        {isNew && <CheckCircle2 className="mx-auto text-gold mb-4" size={48} />}
        <p className="eyebrow mb-2">Order {o.number}</p>
        <h1 className="font-display text-4xl sm:text-5xl">{isNew ? `Thank you, ${o.customer.name.split(" ")[0]}!` : "Your order"}</h1>
        <p className="mt-3 text-ink-2">Status: <b>{STATUS_LABEL[o.status] || o.status}</b></p>
      </div>

      {o.status !== "cancelled" && (
        <div className="flex items-center mb-10">
          {steps.map((st, i) => (
            <div key={st} className="flex-1 flex items-center">
              <div className={`w-3 h-3 rounded-full ${i <= cur ? "bg-gold" : "bg-sand"}`} />
              {i < steps.length - 1 && <div className={`flex-1 h-0.5 ${i < cur ? "bg-gold" : "bg-sand"}`} />}
            </div>
          ))}
        </div>
      )}

      {manual && !o.paymentProof && o.status === "pending" && (
        <div className="card p-6 mb-8">
          <p className="font-semibold mb-1">Complete your payment</p>
          <p className="text-sm text-ink-2 mb-4">Send <b>{formatPKR(o.total)}</b> to the account below, then upload a screenshot so we can confirm your order.</p>
          <div className="rounded-xl bg-cream-2/70 p-4 text-sm space-y-1 mb-5">
            <p className="font-semibold">{o.paymentMethod === "bank" ? acc.bankName : o.paymentMethod === "easypaisa" ? "EasyPaisa" : "JazzCash"}</p>
            <p>Account title: <b>{acc.accountTitle}</b></p>
            <p>Account number: <b>{acc.accountNumber}</b></p>
            {acc.iban && <p>IBAN: <b>{acc.iban}</b></p>}
          </div>
          <PaymentProof number={o.number} accessKey={k} />
        </div>
      )}
      {o.status === "payment_review" && <div className="card p-5 mb-8 text-sm">We received your payment proof. We will confirm your order shortly.</div>}
      {o.paymentMethod === "cod" && o.status === "pending" && <div className="card p-5 mb-8 text-sm">Please keep <b>{formatPKR(o.total)}</b> ready when your parcel arrives. We may call you to confirm.</div>}

      <div className="card p-5">
        {o.items.map((i: any, idx: number) => (
          <div key={idx} className="flex gap-3 items-center py-2">
            <div className="relative w-14 h-16 rounded-lg overflow-hidden bg-cream-2">{i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}</div>
            <div className="flex-1 text-sm"><p>{i.title}</p><p className="text-xs text-muted">{i.variant} × {i.qty}</p></div>
            <span className="text-sm">{formatPKR(i.price * i.qty)}</span>
          </div>
        ))}
        <div className="border-t border-cream-2 mt-3 pt-3 text-sm space-y-1">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatPKR(o.subtotal)}</span></div>
          {o.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>−{formatPKR(o.discount)}</span></div>}
          <div className="flex justify-between"><span>Delivery</span><span>{o.shipping ? formatPKR(o.shipping) : "Free"}</span></div>
          <div className="flex justify-between font-semibold text-base"><span>Total</span><span>{formatPKR(o.total)}</span></div>
        </div>
        <div className="border-t border-cream-2 mt-3 pt-3 text-sm text-ink-2">
          <p>{o.customer.name} · {o.customer.phone}</p><p>{o.customer.address}, {o.customer.city}</p>
        </div>
      </div>
      <p className="text-center text-xs text-muted mt-6">Save this page or note your order number <b>{o.number}</b> to track it later.</p>
      <div className="text-center mt-6"><Link href="/" className="btn btn-light">Continue shopping</Link></div>
    </div>
  );
}
