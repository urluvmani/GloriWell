import { NextRequest, NextResponse, after } from "next/server";
import sharp from "sharp";
import { dbConnect } from "@/lib/db";
import { Order } from "@/lib/models";
import { saveFile } from "@/lib/storage";
import { adminRecipients, sendMail } from "@/lib/mail";
import { adminProofEmail } from "@/lib/emails";

// Customer uploads a screenshot of their EasyPaisa / JazzCash / bank payment.
export async function POST(req: NextRequest, { params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const form = await req.formData();
  const key = String(form.get("key") || "");
  const file = form.get("file") as File | null;
  const ref = String(form.get("ref") || "").slice(0, 80);
  await dbConnect();
  const order: any = await Order.findOne({ number });
  if (!order || !key || order.accessKey !== key) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (file && file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Image is too large (max 8 MB)" }, { status: 400 });
  if (file && file.size > 0) {
    const buf = await sharp(Buffer.from(await file.arrayBuffer())).rotate().resize({ width: 1400, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    order.paymentProof = await saveFile(buf, "jpg", "payments");
  }
  if (ref) order.paymentRef = ref;
  if (order.status === "pending") {
    order.status = "payment_review";
    order.timeline.push({ status: "payment_review", note: "Customer sent payment proof" });
  }
  await order.save();
  after(async () => { const m = adminProofEmail(order.toObject()); for (const to of await adminRecipients()) await sendMail({ to, ...m }); });
  return NextResponse.json({ ok: true });
}
