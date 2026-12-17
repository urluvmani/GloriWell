import { dbConnect } from "./db";
import { Settings } from "./models";

export type PublicSettings = Awaited<ReturnType<typeof getSettings>>;

export async function getSettingsDoc() {
  await dbConnect();
  let s = await Settings.findOne({ key: "main" }).lean();
  if (!s) s = (await Settings.create({ key: "main" })).toObject();
  return s as any;
}

/** Settings safe to send to the browser (no CAPI token). */
export async function getSettings() {
  const s = await getSettingsDoc();
  // never send secrets to the browser
  const { metaCapiToken, cloudinary, _id, __v, ...rest } = s;
  return JSON.parse(JSON.stringify(rest)) as {
    storeName: string; whatsapp: string; instagram: string; facebook: string;
    shippingFee: number; freeShippingOver: number; announcement: string;
    metaPixelId: string; metaTestEventCode?: string;
    heroFrames?: string[]; heroWidth?: number; heroHeight?: number;
    payments: {
      cod: { enabled: boolean; note: string };
      easypaisa: { enabled: boolean; accountTitle: string; accountNumber: string };
      jazzcash: { enabled: boolean; accountTitle: string; accountNumber: string };
      bank: { enabled: boolean; bankName: string; accountTitle: string; accountNumber: string; iban: string };
    };
  };
}
