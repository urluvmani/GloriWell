import { NextRequest, NextResponse, after } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/db";
import { Discount, Order, Product } from "@/lib/models";
import { priceCart } from "@/lib/pricing";
import { sendCapiEvent } from "@/lib/meta-capi";
import { getSession } from "@/lib/auth";
import { adminRecipients, sendMail } from "@/lib/mail";
import { adminNewOrderEmail, orderPlacedEmail } from "@/lib/emails";
import { getSettingsDoc } from "@/lib/settings";

const clean = (v: unknown, n = 200) => String(v ?? "").trim().slice(0, n);

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const c = b.customer || {};
    const customer = { name: clean(c.name, 80), phone: clean(c.phone, 20), email: clean(c.email, 120), address: clean(c.address, 300), city: clean(c.city, 60), notes: clean(c.notes, 500) };
    if (!customer.name || !/^(\+?92|0)?3\d{9}$/.test(customer.phone.replace(/[\s-]/g, "")) || !customer.address || !customer.city) {
      return NextResponse.json({ error: "Please enter your name, a valid mobile number (03XXXXXXXXX), address and city." }, { status: 400 });
    }
    const method = clean(b.paymentMethod, 20);
    const priced = await priceCart(b.lines || [], b.discountCode);
    const pay = priced.settings.payments?.[method];
    if (!pay?.enabled) return NextResponse.json({ error: "Please choose a payment method." }, { status: 400 });
    if (!priced.items.length) return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
    const out = priced.items.find((i) => i.stock < i.qty);
    if (out) return NextResponse.json({ error: `Sorry, only ${out.stock} left of ${out.title}${out.variant ? " (" + out.variant + ")" : ""}.` }, { status: 400 });

    await dbConnect();
    const number = "GW" + Date.now().toString().slice(-6) + crypto.randomInt(10, 99);
    const src = b.source || {};
    const accessKey = crypto.randomBytes(12).toString("hex");
    const session = await getSession();
    const order = await Order.create({
      number, accessKey, customer,
      ...(session ? { userId: session.uid } : {}),
      items: priced.items.map(({ stock, ...i }) => i),
      subtotal: priced.subtotal, discount: priced.discount, discountCode: priced.discountCode, shipping: priced.shipping, total: priced.total,
      paymentMethod: method,
      status: "pending",
      source: { fbclid: clean(src.fbclid), utm_source: clean(src.utm_source), utm_medium: clean(src.utm_medium), utm_campaign: clean(src.utm_campaign), utm_content: clean(src.utm_content), fromAd: !!src.fromAd },
      visitorId: clean(b.visitorId, 64),
      timeline: [{ status: "pending", note: "Order placed" }],
    });
    // stock + discount usage
    for (const i of priced.items) {
      if (i.variant) await Product.updateOne({ _id: i.productId, "variants.name": i.variant }, { $inc: { "variants.$.stock": -i.qty, stock: -i.qty } });
      else await Product.updateOne({ _id: i.productId }, { $inc: { stock: -i.qty } });
    }
    if (priced.discountCode) await Discount.updateOne({ code: priced.discountCode }, { $inc: { uses: 1 } });

    await sendCapiEvent({
      eventName: "Purchase", eventId: clean(b.eventId, 64) || number, url: clean(b.url, 300),
      ip: (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || undefined, userAgent: req.headers.get("user-agent") || undefined,
      fbp: clean(b.fbp), fbc: clean(b.fbc), user: { email: customer.email, phone: customer.phone, name: customer.name, city: customer.city },
      custom: { value: priced.total, currency: "PKR", content_ids: priced.items.map((i) => i.productId), content_type: "product", num_items: priced.items.reduce((a, i) => a + i.qty, 0), order_id: number },
    });
    // emails go out after the response, so checkout stays fast
    after(async () => {
      const o = order.toObject();
      const s = await getSettingsDoc();
      if (customer.email) { const m = orderPlacedEmail(o, s.payments); await sendMail({ to: customer.email, toName: customer.name, ...m }); }
      const a = adminNewOrderEmail(o);
      for (const to of await adminRecipients()) await sendMail({ to, ...a, replyTo: customer.email || undefined });
    });
    return NextResponse.json({ number: order.number, key: accessKey, total: order.total });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
