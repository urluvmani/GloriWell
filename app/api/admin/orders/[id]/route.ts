import { NextRequest, NextResponse, after } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Order, Product } from "@/lib/models";
import { ORDER_STATUSES } from "@/lib/catalog";
import { sendMail } from "@/lib/mail";
import { orderStatusEmail, STATUS_EMAILS } from "@/lib/emails";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: NextRequest, { params }: Ctx) => {
  const { status, note, notify = true } = await req.json();
  if (!ORDER_STATUSES.includes(status)) return NextResponse.json({ error: "Bad status" }, { status: 400 });
  const o: any = await Order.findById((await params).id);
  if (!o) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // put stock back when an order is cancelled
  if (status === "cancelled" && o.status !== "cancelled") {
    for (const i of o.items) {
      if (i.variant) await Product.updateOne({ _id: i.productId, "variants.name": i.variant }, { $inc: { "variants.$.stock": i.qty, stock: i.qty } });
      else await Product.updateOne({ _id: i.productId }, { $inc: { stock: i.qty } });
    }
  }
  const changed = o.status !== status;
  o.status = status;
  o.timeline.push({ status, note: String(note || "").slice(0, 300) });
  await o.save();
  // tell the customer (if they gave an email) when the status really changed
  if (changed && notify && o.customer?.email && STATUS_EMAILS.includes(status)) {
    after(async () => { const m = orderStatusEmail(o.toObject(), status, String(note || "").slice(0, 300)); await sendMail({ to: o.customer.email, toName: o.customer.name, ...m }); });
  }
  return NextResponse.json(o);
});

export const DELETE = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  await Order.findByIdAndDelete((await params).id);
  return NextResponse.json({ ok: true });
});
