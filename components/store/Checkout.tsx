"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, Smartphone, Landmark, Wallet, Loader2, Lock } from "lucide-react";
import { useCart } from "./Cart";
import { track, getSource, getVisitorId, newEventId, cookie } from "./Tracking";
import { formatPKR } from "@/lib/catalog";
import type { PublicSettings } from "@/lib/settings";

type Totals = { subtotal: number; discount: number; discountCode: string; error?: string; shipping: number; total: number };

export default function Checkout({ payments }: { payments: PublicSettings["payments"] }) {
  const { items, clear, ready } = useCart();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", email: "", city: "", address: "", notes: "" });
  const methods = [
    { id: "cod", label: "Cash on Delivery", icon: Banknote, on: payments.cod.enabled },
    { id: "easypaisa", label: "EasyPaisa", icon: Smartphone, on: payments.easypaisa.enabled },
    { id: "jazzcash", label: "JazzCash", icon: Wallet, on: payments.jazzcash.enabled },
    { id: "bank", label: "Bank Transfer", icon: Landmark, on: payments.bank.enabled },
  ].filter((m) => m.on);
  const [method, setMethod] = useState(methods[0]?.id || "cod");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState("");
  const [totals, setTotals] = useState<Totals | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const lines = items.map((i) => ({ productId: i.productId, variant: i.variant, qty: i.qty }));
  const linesKey = JSON.stringify(lines);

  useEffect(() => {
    if (!items.length) return;
    fetch("/api/discounts/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines, code: applied }) })
      .then((r) => r.json()).then(setTotals);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey, applied]);

  useEffect(() => {
    if (items.length) track("InitiateCheckout", { value: items.reduce((a, b) => a + b.price * b.qty, 0), currency: "PKR", num_items: items.length, content_ids: items.map((i) => i.productId) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // logged-in customers: fill in their saved details
  useEffect(() => {
    fetch("/api/account").then((r) => r.json()).then(({ user }) => {
      if (!user) return;
      setForm((f) => ({ ...f, name: f.name || user.name || "", email: f.email || user.email || "", phone: f.phone || user.phone || "", city: f.city || user.city || "", address: f.address || user.address || "" }));
    }).catch(() => {});
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const eventId = newEventId();
    const r = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customer: form, lines, paymentMethod: method, discountCode: applied, source: getSource(), visitorId: getVisitorId(), eventId, url: location.href, fbp: cookie("_fbp"), fbc: cookie("_fbc") }),
    });
    const j = await r.json();
    if (!r.ok) { setErr(j.error || "Could not place order"); setBusy(false); return; }
    track("Purchase", { value: j.total, currency: "PKR", content_ids: items.map((i) => i.productId), content_type: "product", num_items: items.length }, { eventId });
    clear();
    router.push(`/order/${j.number}?k=${j.key}&new=1`);
  };

  if (!ready) return <div className="min-h-[60vh]" />;
  if (!items.length) {
    return (
      <div className="mx-auto max-w-xl px-6 py-28 text-center">
        <h1 className="font-display text-4xl mb-3">Your bag is empty</h1>
        <Link href="/" className="btn btn-dark mt-4">Start shopping</Link>
      </div>
    );
  }

  const p = payments as Record<string, Record<string, string | boolean>>;
  return (
    <form onSubmit={submit} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 grid lg:grid-cols-[1fr_400px] gap-10">
      <div className="space-y-8">
        <h1 className="font-display text-4xl sm:text-5xl">Checkout</h1>
        <section className="space-y-4">
          <p className="eyebrow">Delivery details</p>
          <div><label className="label">Full name</label><input required className="input" value={form.name} onChange={set("name")} autoComplete="name" /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Mobile number</label><input required className="input" inputMode="tel" placeholder="03XX XXXXXXX" value={form.phone} onChange={set("phone")} autoComplete="tel" /></div>
            <div><label className="label">Email (optional — for order updates)</label><input type="email" className="input" value={form.email} onChange={set("email")} autoComplete="email" /></div>
          </div>
          <div><label className="label">City</label><input required className="input" value={form.city} onChange={set("city")} autoComplete="address-level2" /></div>
          <div><label className="label">Full address</label><textarea required rows={3} className="input" value={form.address} onChange={set("address")} autoComplete="street-address" /></div>
          <div><label className="label">Order notes (optional)</label><input className="input" value={form.notes} onChange={set("notes")} /></div>
        </section>

        <section className="space-y-3">
          <p className="eyebrow">Payment</p>
          {methods.map((m) => (
            <label key={m.id} className={`block card p-4 cursor-pointer transition ${method === m.id ? "!border-ink ring-1 ring-ink" : ""}`}>
              <div className="flex items-center gap-3">
                <input type="radio" name="pay" checked={method === m.id} onChange={() => { setMethod(m.id); track("AddPaymentInfo", { payment_type: m.id }); }} className="accent-ink w-4 h-4" />
                <m.icon size={18} className="text-gold" />
                <span className="font-medium text-sm">{m.label}</span>
              </div>
              {method === m.id && (
                <div className="mt-3 ml-7 text-sm text-ink-2 space-y-1">
                  {m.id === "cod" && <p>{payments.cod.note}</p>}
                  {(m.id === "easypaisa" || m.id === "jazzcash" || m.id === "bank") && (
                    <>
                      <p>Place your order, then send the payment to the account below and upload the screenshot on the next page.</p>
                      <div className="mt-2 rounded-xl bg-cream-2/70 p-3 space-y-0.5">
                        {m.id === "bank" && <p><b>Bank:</b> {String(p.bank.bankName)}</p>}
                        <p><b>Account title:</b> {String(p[m.id].accountTitle)}</p>
                        <p><b>{m.id === "bank" ? "Account no." : "Mobile account"}:</b> {String(p[m.id].accountNumber)}</p>
                        {m.id === "bank" && p.bank.iban && <p><b>IBAN:</b> {String(p.bank.iban)}</p>}
                      </div>
                    </>
                  )}
                </div>
              )}
            </label>
          ))}
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 self-start card p-5 space-y-4">
        <p className="font-semibold">Order summary</p>
        <div className="space-y-3 max-h-72 overflow-y-auto">
          {items.map((i) => (
            <div key={i.key} className="flex gap-3 items-center">
              <div className="relative w-14 h-16 rounded-lg overflow-hidden bg-cream-2 shrink-0">
                {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                <span className="absolute -top-1 -right-1 bg-ink text-cream text-[10px] w-5 h-5 rounded-full grid place-items-center">{i.qty}</span>
              </div>
              <div className="flex-1 min-w-0 text-sm"><p className="truncate">{i.title}</p>{i.variant && <p className="text-xs text-muted">{i.variant}</p>}</div>
              <span className="text-sm">{formatPKR(i.price * i.qty)}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input className="input !h-11" placeholder="Discount code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="button" onClick={() => setApplied(code.trim())} className="btn btn-light !h-11 !px-4">Apply</button>
        </div>
        {totals?.error && applied && <p className="text-xs text-red-600">{totals.error}</p>}
        <div className="text-sm space-y-2 border-t border-cream-2 pt-4">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatPKR(totals?.subtotal ?? 0)}</span></div>
          {!!totals?.discount && <div className="flex justify-between text-lilac"><span>Discount ({totals.discountCode})</span><span>−{formatPKR(totals.discount)}</span></div>}
          <div className="flex justify-between"><span>Delivery</span><span>{totals ? (totals.shipping ? formatPKR(totals.shipping) : "Free") : "…"}</span></div>
          <div className="flex justify-between text-base font-semibold pt-2 border-t border-cream-2"><span>Total</span><span>{formatPKR(totals?.total ?? 0)}</span></div>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button disabled={busy || !totals} className="btn btn-dark w-full">{busy ? <Loader2 className="animate-spin" size={18} /> : <Lock size={15} />} Place order</button>
      </aside>
    </form>
  );
}
