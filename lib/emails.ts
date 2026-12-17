import { formatPKR, STATUS_LABEL } from "./catalog";

// Email-safe HTML (tables + inline styles) in the store's look.
const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5173").replace(/\/$/, "");
const abs = (u?: string) => (!u ? "" : u.startsWith("http") ? u : SITE() + u);
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function layout(title: string, body: string, preheader = "") {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>${esc(title)}</title></head>
<body style="margin:0;background:#f3ece3;font-family:Helvetica,Arial,sans-serif;color:#1d1a17">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ece3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf9;border-radius:20px;overflow:hidden">
<tr><td style="padding:28px 28px 8px;text-align:center;font-family:Georgia,serif;font-size:28px;letter-spacing:4px">GLORI<i style="color:#b08d57">well</i></td></tr>
<tr><td style="padding:8px 28px 28px;font-size:15px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:18px 28px;background:#1d1a17;color:#cfc6ba;font-size:12px;text-align:center">GloriWell · Fine jewellery · <a href="${SITE()}" style="color:#e6d3b3">${SITE().replace(/^https?:\/\//, "")}</a></td></tr>
</table></td></tr></table></body></html>`;
}
const button = (href: string, text: string) =>
  `<p style="text-align:center;margin:26px 0"><a href="${href}" style="background:#1d1a17;color:#fffdf9;text-decoration:none;padding:14px 28px;border-radius:999px;font-weight:bold;font-size:13px;letter-spacing:1px;text-transform:uppercase;display:inline-block">${esc(text)}</a></p>`;
const h1 = (t: string) => `<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:30px;margin:10px 0 12px;text-align:center">${t}</h1>`;

type OrderLike = {
  number: string; accessKey?: string; status?: string; paymentMethod: string; paymentRef?: string;
  customer: { name?: string; phone?: string; email?: string; address?: string; city?: string };
  items: { title: string; variant?: string; image?: string; price: number; qty: number }[];
  subtotal: number; discount?: number; shipping: number; total: number;
};
type Payments = Record<string, { enabled?: boolean; accountTitle?: string; accountNumber?: string; bankName?: string; iban?: string; note?: string }>;

const orderLink = (o: OrderLike) => `${SITE()}/order/${o.number}${o.accessKey ? `?k=${o.accessKey}` : ""}`;
const METHOD: Record<string, string> = { cod: "Cash on Delivery", easypaisa: "EasyPaisa", jazzcash: "JazzCash", bank: "Bank transfer" };

function itemsTable(o: OrderLike) {
  const rows = o.items.map((i) => `<tr>
    <td style="padding:8px 0;width:60px">${i.image ? `<img src="${abs(i.image)}" width="52" height="52" style="border-radius:10px;object-fit:cover;display:block" alt="">` : ""}</td>
    <td style="padding:8px 10px;font-size:14px">${esc(i.title)}${i.variant ? `<br><span style="color:#8a8178;font-size:12px">${esc(i.variant)}</span>` : ""}<br><span style="color:#8a8178;font-size:12px">Qty ${i.qty}</span></td>
    <td style="padding:8px 0;text-align:right;font-size:14px;white-space:nowrap">${formatPKR(i.price * i.qty)}</td></tr>`).join("");
  const line = (l: string, v: string, b = false) => `<tr><td></td><td style="padding:3px 10px;font-size:13px;${b ? "font-weight:bold;font-size:15px" : "color:#5c544c"}">${l}</td><td style="padding:3px 0;text-align:right;${b ? "font-weight:bold;font-size:15px" : "font-size:13px"}">${v}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #eee5d9;border-bottom:1px solid #eee5d9;margin:18px 0">${rows}
    ${line("Subtotal", formatPKR(o.subtotal))}${o.discount ? line("Discount", "− " + formatPKR(o.discount)) : ""}${line("Delivery", o.shipping ? formatPKR(o.shipping) : "Free")}${line("Total", formatPKR(o.total), true)}</table>`;
}

function paymentBox(o: OrderLike, payments?: Payments) {
  const p = payments?.[o.paymentMethod];
  if (o.paymentMethod === "cod") return `<p style="background:#f6f0e7;border-radius:14px;padding:14px 16px;font-size:14px"><b>Cash on Delivery</b> — please keep ${formatPKR(o.total)} ready when the rider arrives.${p?.note ? `<br>${esc(p.note)}` : ""}</p>`;
  if (!p) return "";
  const rows = [p.bankName && ["Bank", p.bankName], p.accountTitle && ["Account title", p.accountTitle], p.accountNumber && ["Account number", p.accountNumber], p.iban && ["IBAN", p.iban]]
    .filter(Boolean).map((r) => `<tr><td style="color:#8a8178;font-size:13px;padding:2px 12px 2px 0">${(r as string[])[0]}</td><td style="font-weight:bold;font-size:14px">${esc((r as string[])[1])}</td></tr>`).join("");
  return `<div style="background:#f6f0e7;border-radius:14px;padding:14px 16px;font-size:14px">
    <b>Please send ${formatPKR(o.total)} via ${METHOD[o.paymentMethod] || o.paymentMethod}</b>
    <table role="presentation" style="margin:8px 0">${rows}</table>
    After paying, upload the screenshot on your order page so we can confirm it quickly.</div>`;
}

export function orderPlacedEmail(o: OrderLike, payments?: Payments) {
  const first = esc((o.customer.name || "").split(" ")[0] || "there");
  return {
    subject: `Order #${o.number} received — GloriWell`,
    html: layout(`Order #${o.number}`, `${h1("Thank you!")}
      <p style="text-align:center;margin:0 0 6px">Hi ${first}, we've received your order <b>#${esc(o.number)}</b>.</p>
      <p style="text-align:center;color:#8a8178;font-size:13px;margin:0">Payment: ${METHOD[o.paymentMethod] || esc(o.paymentMethod)}</p>
      ${itemsTable(o)}${paymentBox(o, payments)}
      <p style="font-size:13px;color:#5c544c;margin-top:18px"><b>Delivering to</b><br>${esc(o.customer.name)} · ${esc(o.customer.phone)}<br>${esc(o.customer.address)}, ${esc(o.customer.city)}</p>
      ${button(orderLink(o), "View your order")}`, `Order #${o.number} — ${formatPKR(o.total)}`),
  };
}

const STATUS_MSG: Record<string, [string, string]> = {
  payment_review: ["Payment received", "We've got your payment screenshot and are checking it now."],
  confirmed: ["Order confirmed", "Your order is confirmed and is being packed with care."],
  shipped: ["On its way!", "Your order has been handed to the courier and will reach you soon."],
  delivered: ["Delivered", "Your order has been delivered. We hope you love it — tag us when you wear it!"],
  cancelled: ["Order cancelled", "Your order has been cancelled. If this is a mistake, just reply or message us on WhatsApp."],
};
export const STATUS_EMAILS = Object.keys(STATUS_MSG);

export function orderStatusEmail(o: OrderLike, status: string, note?: string) {
  const [title, msg] = STATUS_MSG[status] || [STATUS_LABEL[status] || status, "Your order status has been updated."];
  return {
    subject: `${title} — order #${o.number}`,
    html: layout(title, `${h1(esc(title))}
      <p style="text-align:center">Hi ${esc((o.customer.name || "").split(" ")[0] || "there")}, ${esc(msg)}</p>
      ${note ? `<p style="background:#f6f0e7;border-radius:14px;padding:12px 16px;font-size:14px">${esc(note)}</p>` : ""}
      ${itemsTable(o)}${button(orderLink(o), "Track your order")}`, `${title} — #${o.number}`),
  };
}

export function adminNewOrderEmail(o: OrderLike) {
  return {
    subject: `🛍 New order #${o.number} — ${formatPKR(o.total)} (${METHOD[o.paymentMethod] || o.paymentMethod})`,
    html: layout("New order", `${h1("New order")}
      <p style="text-align:center"><b>#${esc(o.number)}</b> · ${formatPKR(o.total)} · ${METHOD[o.paymentMethod] || esc(o.paymentMethod)}</p>
      <p style="font-size:14px">${esc(o.customer.name)} · ${esc(o.customer.phone)}${o.customer.email ? ` · ${esc(o.customer.email)}` : ""}<br>${esc(o.customer.address)}, ${esc(o.customer.city)}</p>
      ${itemsTable(o)}${button(`${SITE()}/admin/orders`, "Open in admin")}`),
  };
}

export function adminProofEmail(o: OrderLike) {
  return {
    subject: `💳 Payment proof for order #${o.number} — ${formatPKR(o.total)}`,
    html: layout("Payment proof", `${h1("Payment proof received")}
      <p style="text-align:center">${esc(o.customer.name)} sent a payment screenshot for <b>#${esc(o.number)}</b> (${formatPKR(o.total)} via ${METHOD[o.paymentMethod] || esc(o.paymentMethod)}).${o.paymentRef ? `<br>Transaction ID: <b>${esc(o.paymentRef)}</b>` : ""}</p>
      ${button(`${SITE()}/admin/orders`, "Check & confirm")}`),
  };
}

export function welcomeEmail(name: string) {
  return {
    subject: "Welcome to GloriWell ✨",
    html: layout("Welcome", `${h1("Welcome, " + esc(name.split(" ")[0]))}
      <p style="text-align:center">Your account is ready. You can see all your orders in one place and check out faster next time.</p>
      ${button(`${SITE()}/collections/rings`, "Start shopping")}`),
  };
}

export function resetPasswordEmail(name: string, link: string) {
  return {
    subject: "Reset your GloriWell password",
    html: layout("Reset password", `${h1("Reset your password")}
      <p style="text-align:center">Hi ${esc(name.split(" ")[0] || "there")}, tap the button below to choose a new password. The link works for 1 hour.</p>
      ${button(link, "Choose a new password")}
      <p style="text-align:center;color:#8a8178;font-size:12px">If you didn't ask for this, you can ignore this email — your password stays the same.</p>`),
  };
}

export function testEmail() {
  return { subject: "GloriWell test email ✅", html: layout("Test", `${h1("Emails are working")}<p style="text-align:center">Brevo is set up correctly. Customers will now get order emails.</p>`) };
}
