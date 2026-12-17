import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Settings } from "@/lib/models";
import { getSettingsDoc } from "@/lib/settings";
import { getCloudinaryConfig } from "@/lib/cloudinary";
import { mailConfigured, mailProblem } from "@/lib/mail";

export const GET = adminRoute(async () => {
  const s = await getSettingsDoc();
  const c = s.cloudinary || {};
  const cloud = await getCloudinaryConfig();
  return NextResponse.json({
    ...s,
    metaCapiToken: s.metaCapiToken ? "••••••" + String(s.metaCapiToken).slice(-4) : "", hasCapiToken: !!s.metaCapiToken,
    // the secret is never sent back, only whether one is saved
    cloudinary: { cloudName: c.cloudName || process.env.CLOUDINARY_CLOUD_NAME || "", apiKey: c.apiKey || process.env.CLOUDINARY_API_KEY || "", apiSecret: "", hasSecret: !!c.apiSecret },
    integrations: {
      cloudinary: cloud ? { on: true, source: cloud.source, cloudName: cloud.cloudName } : { on: false },
      email: { on: mailConfigured(), problem: process.env.BREVO_API_KEY || process.env.MAIL_FROM_EMAIL ? mailProblem() : "", from: process.env.MAIL_FROM_EMAIL || "", notify: process.env.ADMIN_NOTIFY_EMAIL || "" },
      database: (process.env.MONGODB_URI || "").startsWith("mongodb+srv://") ? "atlas" : "local",
    },
  });
});

export const PUT = adminRoute(async (req: NextRequest) => {
  const b = await req.json();
  const t = (v: unknown, n = 300) => String(v ?? "").trim().slice(0, n);
  const pay = b.payments || {};
  const update: Record<string, unknown> = {
    storeName: t(b.storeName, 60) || "GloriWell", whatsapp: t(b.whatsapp, 20), instagram: t(b.instagram), facebook: t(b.facebook),
    shippingFee: Number(b.shippingFee) || 0, freeShippingOver: Number(b.freeShippingOver) || 0, announcement: t(b.announcement, 160),
    heroFrames: Array.isArray(b.heroFrames) ? b.heroFrames.map((x: unknown) => t(x, 500)).slice(0, 240) : [],
    heroWidth: Number(b.heroWidth) || 0, heroHeight: Number(b.heroHeight) || 0,
    metaPixelId: t(b.metaPixelId, 30).replace(/\D/g, ""), metaTestEventCode: t(b.metaTestEventCode, 30),
    payments: {
      cod: { enabled: !!pay.cod?.enabled, note: t(pay.cod?.note) },
      easypaisa: { enabled: !!pay.easypaisa?.enabled, accountTitle: t(pay.easypaisa?.accountTitle, 80), accountNumber: t(pay.easypaisa?.accountNumber, 40) },
      jazzcash: { enabled: !!pay.jazzcash?.enabled, accountTitle: t(pay.jazzcash?.accountTitle, 80), accountNumber: t(pay.jazzcash?.accountNumber, 40) },
      bank: { enabled: !!pay.bank?.enabled, bankName: t(pay.bank?.bankName, 80), accountTitle: t(pay.bank?.accountTitle, 80), accountNumber: t(pay.bank?.accountNumber, 40), iban: t(pay.bank?.iban, 40) },
    },
  };
  // token is only replaced when a new one is typed (the masked value is ignored)
  if (typeof b.metaCapiToken === "string" && b.metaCapiToken && !b.metaCapiToken.startsWith("••")) update.metaCapiToken = t(b.metaCapiToken, 600);
  if (b.clearCapiToken) update.metaCapiToken = "";
  // Cloudinary: secret only replaced when a new one is typed
  const c = b.cloudinary || {};
  update["cloudinary.cloudName"] = t(c.cloudName, 80).replace(/[^a-zA-Z0-9_-]/g, "");
  update["cloudinary.apiKey"] = t(c.apiKey, 40).replace(/\D/g, "");
  if (typeof c.apiSecret === "string" && c.apiSecret.trim()) update["cloudinary.apiSecret"] = t(c.apiSecret, 80);
  if (b.clearCloudinarySecret) update["cloudinary.apiSecret"] = "";
  await Settings.updateOne({ key: "main" }, { $set: update }, { upsert: true });
  return NextResponse.json({ ok: true });
});
