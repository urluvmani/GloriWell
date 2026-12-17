"use client";
import { useEffect, useState } from "react";
import { Loader2, Check } from "lucide-react";
import VideoFramesUploader from "@/components/admin/VideoFramesUploader";

export default function SettingsPage() {
  const [s, setS] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const [mailBusy, setMailBusy] = useState(false);
  const [mailMsg, setMailMsg] = useState("");
  const [mailTo, setMailTo] = useState("");
  useEffect(() => { fetch("/api/admin/settings").then((r) => r.json()).then(setS); }, []);
  if (!s) return <Loader2 className="animate-spin" />;
  const testMail = async () => {
    setMailBusy(true); setMailMsg("");
    const r = await fetch("/api/admin/test-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: mailTo }) });
    const j = await r.json().catch(() => ({}));
    setMailBusy(false);
    setMailMsg(r.ok ? `Sent to ${j.to} — check the inbox (and spam).` : j.error || "Failed.");
  };
  const set = (path: string, v: unknown) => setS((x: any) => { const c = structuredClone(x); const ks = path.split("."); let o = c; ks.slice(0, -1).forEach((k) => (o = o[k] ??= {})); o[ks.at(-1)!] = v; return c; });
  const F = ({ label, path, type = "text", ph }: { label: string; path: string; type?: string; ph?: string }) => {
    const v = path.split(".").reduce((o: any, k) => o?.[k], s);
    return <div><label className="label">{label}</label><input className="input" type={type} placeholder={ph} value={v ?? ""} onChange={(e) => set(path, type === "number" ? Number(e.target.value) : e.target.value)} /></div>;
  };
  const Toggle = ({ path, label }: { path: string; label: string }) => (
    <label className="flex items-center gap-2 font-semibold text-sm"><input type="checkbox" className="w-4 h-4 accent-ink" checked={!!path.split(".").reduce((o: any, k) => o?.[k], s)} onChange={(e) => set(path, e.target.checked)} />{label}</label>
  );
  const save = async () => {
    setBusy(true);
    const r = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    setBusy(false);
    if (r.ok) { setOk(true); setTimeout(() => setOk(false), 2000); fetch("/api/admin/settings").then((r) => r.json()).then(setS); } else alert("Save failed");
  };
  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between"><h1 className="font-display text-4xl">Settings</h1>
        <button onClick={save} disabled={busy} className="btn btn-dark !h-11">{busy ? <Loader2 size={15} className="animate-spin" /> : ok ? <Check size={15} /> : null}{ok ? "Saved" : "Save"}</button></div>

      <section className="card p-5 space-y-4">
        <p className="font-semibold flex items-center gap-2">Cloudinary (photo hosting) <Pill on={s.integrations?.cloudinary?.on} /></p>
        <p className="text-xs text-muted">All new uploads (product photos, try-on photos, 360° frames, payment screenshots) go to your Cloudinary account and load fast from its CDN. Find these in Cloudinary → Settings → API Keys.</p>
        {s.integrations?.cloudinary?.source === "env" && <p className="text-xs rounded-lg bg-cream-2 px-3 py-2">Using the keys from the server&apos;s .env file (cloud: <b>{s.integrations.cloudinary.cloudName}</b>). Values typed here are only used when .env has none.</p>}
        {F({ label: "Cloud name", path: "cloudinary.cloudName", ph: "e.g. mycloud" })}
        {F({ label: "API key", path: "cloudinary.apiKey", ph: "15 digit number" })}
        {F({ label: s.cloudinary?.hasSecret ? "API secret (saved — type a new one to replace)" : "API secret", path: "cloudinary.apiSecret", type: "password", ph: s.cloudinary?.hasSecret ? "••••••••" : "paste the API secret" })}
        {s.cloudinary?.hasSecret && <label className="flex items-center gap-2 text-xs"><input type="checkbox" onChange={(e) => set("clearCloudinarySecret", e.target.checked)} /> Remove saved secret</label>}
        <p className="text-xs text-muted">The secret is stored on the server only and is never shown again.</p>
      </section>

      <section className="card p-5 space-y-3">
        <p className="font-semibold flex items-center gap-2">Emails (Brevo) <Pill on={s.integrations?.email?.on} /></p>
        {s.integrations?.email?.on ? (
          <p className="text-sm">Sending from <b>{s.integrations.email.from}</b>. New-order alerts go to <b>{s.integrations.email.notify || "every admin account"}</b>.</p>
        ) : (
          s.integrations?.email?.problem ? <p className="text-sm rounded-lg bg-amber-50 text-amber-900 px-3 py-2">Almost there: {s.integrations.email.problem}</p> :
          <p className="text-sm text-muted">Not set up. Add <code>BREVO_API_KEY</code> and <code>MAIL_FROM_EMAIL</code> to the .env file (and to Vercel → Environment Variables), then restart.</p>
        )}
        <p className="text-xs text-muted">Sent automatically: order confirmation with payment details, status updates (payment received, confirmed, shipped, delivered, cancelled), new-order and payment-screenshot alerts to you, welcome email, and password reset.</p>
        <div className="flex gap-2"><input className="input flex-1" type="email" placeholder="Send test to (your email)" value={mailTo} onChange={(e) => setMailTo(e.target.value)} />
        <button onClick={testMail} disabled={mailBusy} className="btn btn-ghost !h-10 shrink-0">{mailBusy && <Loader2 size={14} className="animate-spin" />}Send test email</button></div>
        {mailMsg && <p className="text-sm">{mailMsg}</p>}
      </section>

      <section className="card p-5 space-y-1">
        <p className="font-semibold flex items-center gap-2">Database <Pill on={s.integrations?.database === "atlas"} onText="MongoDB Atlas" offText="Local MongoDB" /></p>
        <p className="text-xs text-muted">Set with <code>MONGODB_URI</code> in .env. Use your Atlas connection string (mongodb+srv://…) before going live on Vercel.</p>
      </section>

      <section className="card p-5 space-y-4">
        <p className="font-semibold">Meta Pixel (Facebook / Instagram ads)</p>
        {F({ label: "Pixel ID", path: "metaPixelId", ph: "e.g. 1234567890123456" })}
        {F({ label: "Conversions API access token (recommended)", path: "metaCapiToken", ph: "EAAB…" })}
        {s.hasCapiToken && <label className="flex items-center gap-2 text-xs"><input type="checkbox" onChange={(e) => set("clearCapiToken", e.target.checked)} /> Remove saved token</label>}
        {F({ label: "Test event code (only while testing in Events Manager)", path: "metaTestEventCode", ph: "TEST12345" })}
        <p className="text-xs text-muted leading-relaxed">Events sent: PageView, ViewContent, Search, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase (+ custom TryOn & View3D). Get the Pixel ID and token in Meta Events Manager → your dataset → Settings → “Generate access token”. With the token, events are also sent from the server, so iPhone/ad-blocker visitors are still counted.</p>
      </section>

      <section className="card p-5 space-y-4">
        <p className="font-semibold">Payment methods</p>
        <div className="space-y-3 border-b border-cream-2 pb-4">{Toggle({ path: "payments.cod.enabled", label: "Cash on Delivery" })}{F({ label: "Note shown to customer", path: "payments.cod.note" })}</div>
        <div className="space-y-3 border-b border-cream-2 pb-4">{Toggle({ path: "payments.easypaisa.enabled", label: "EasyPaisa" })}<div className="grid sm:grid-cols-2 gap-3">{F({ label: "Account title", path: "payments.easypaisa.accountTitle" })}{F({ label: "EasyPaisa number", path: "payments.easypaisa.accountNumber" })}</div></div>
        <div className="space-y-3 border-b border-cream-2 pb-4">{Toggle({ path: "payments.jazzcash.enabled", label: "JazzCash" })}<div className="grid sm:grid-cols-2 gap-3">{F({ label: "Account title", path: "payments.jazzcash.accountTitle" })}{F({ label: "JazzCash number", path: "payments.jazzcash.accountNumber" })}</div></div>
        <div className="space-y-3">{Toggle({ path: "payments.bank.enabled", label: "Bank transfer" })}<div className="grid sm:grid-cols-2 gap-3">{F({ label: "Bank name", path: "payments.bank.bankName" })}{F({ label: "Account title", path: "payments.bank.accountTitle" })}{F({ label: "Account number", path: "payments.bank.accountNumber" })}{F({ label: "IBAN", path: "payments.bank.iban" })}</div></div>
      </section>

      <section className="card p-5 space-y-4">
        <p className="font-semibold">Store & delivery</p>
        <div className="grid sm:grid-cols-2 gap-3">
          {F({ label: "Delivery fee (Rs)", path: "shippingFee", type: "number" })}
          {F({ label: "Free delivery above (Rs, 0 = never)", path: "freeShippingOver", type: "number" })}
          {F({ label: "WhatsApp number", path: "whatsapp", ph: "923001234567" })}
          {F({ label: "Instagram link", path: "instagram" })}
          {F({ label: "Facebook page link", path: "facebook" })}
        </div>
        {F({ label: "Announcement bar", path: "announcement" })}
      </section>

      <section className="card p-5 space-y-4">
        <p className="font-semibold">Home page hero video</p>
        <VideoFramesUploader value={{ frames: s.heroFrames || [], width: s.heroWidth || 0, height: s.heroHeight || 0 }}
          onChange={(r) => setS({ ...s, heroFrames: r.frames, heroWidth: r.width, heroHeight: r.height })} set="hero" aspect={null} defaultCount={96} maxW={1280}
          hint="Optional. A 5–8 second video of a hand putting on the ring and showing it, plain background, phone on a tripod. It plays as the visitor scrolls. Without it, the photo animation is used. Remember to Save." />
      </section>
    </div>
  );
}

function Pill({ on, onText = "Connected", offText = "Not set up" }: { on?: boolean; onText?: string; offText?: string }) {
  return <span className={`text-[10px] font-semibold uppercase tracking-wider rounded-full px-2 py-0.5 ${on ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{on ? onText : offText}</span>;
}
