import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Event } from "@/lib/models";
import { sendCapiEvent } from "@/lib/meta-capi";

const ALLOWED = new Set(["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Purchase", "Search", "TryOn", "View3D", "Contact", "AddPaymentInfo"]);

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    if (!ALLOWED.has(b.name)) return NextResponse.json({ ok: false }, { status: 400 });
    const ua = req.headers.get("user-agent") || "";
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || undefined;
    const source = b.source && typeof b.source === "object" ? b.source : {};
    await dbConnect();
    await Event.create({
      visitorId: String(b.visitorId || "").slice(0, 64),
      name: b.name,
      path: String(b.path || "").slice(0, 300),
      data: b.data,
      fromAd: !!source.fromAd,
      source,
      device: /mobile|android|iphone/i.test(ua) ? "mobile" : "desktop",
    });
    // Purchase is sent from the server when the order is placed (with customer details) — skip here to avoid doubles.
    if (b.name !== "Purchase" && b.name !== "TryOn" && b.name !== "View3D") {
      sendCapiEvent({ eventName: b.name, eventId: b.eventId, url: b.url, ip, userAgent: ua, fbp: b.fbp, fbc: b.fbc, custom: b.data });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
