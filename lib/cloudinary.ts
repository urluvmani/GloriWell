import crypto from "crypto";
import { getSettingsDoc } from "./settings";

export type CloudinaryConfig = { cloudName: string; apiKey: string; apiSecret: string; source: "env" | "admin" };

/** Credentials from .env (CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET) first, then from Admin → Settings. */
export async function getCloudinaryConfig(): Promise<CloudinaryConfig | null> {
  const url = process.env.CLOUDINARY_URL; // cloudinary://KEY:SECRET@CLOUD
  if (url) {
    const m = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
    if (m) return { apiKey: m[1], apiSecret: m[2], cloudName: m[3], source: "env" };
  }
  const env = { cloudName: process.env.CLOUDINARY_CLOUD_NAME || "", apiKey: process.env.CLOUDINARY_API_KEY || "", apiSecret: process.env.CLOUDINARY_API_SECRET || "" };
  if (env.cloudName && env.apiKey && env.apiSecret) return { ...env, source: "env" };
  try {
    const s = await getSettingsDoc();
    const c = s.cloudinary || {};
    const cfg = { cloudName: env.cloudName || c.cloudName || "", apiKey: env.apiKey || c.apiKey || "", apiSecret: env.apiSecret || c.apiSecret || "" };
    if (cfg.cloudName && cfg.apiKey && cfg.apiSecret) return { ...cfg, source: "admin" };
  } catch { /* no DB yet */ }
  return null;
}

const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "avif", "gif"]);

/** Signed upload; returns the https URL. Images go up as images (Cloudinary's CDN), anything else (e.g. .glb) as raw files. */
export async function uploadToCloudinary(cfg: CloudinaryConfig, buf: Buffer, ext: string, folder: string) {
  const resource = IMAGE_EXT.has(ext.toLowerCase()) ? "image" : "raw";
  const params: Record<string, string> = {
    folder: `gloriwell/${folder}`.replace(/[^a-zA-Z0-9/_-]/g, ""),
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const signature = crypto.createHash("sha1").update(toSign + cfg.apiSecret).digest("hex");
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(buf)]), `upload.${ext}`);
  for (const [k, v] of Object.entries(params)) form.set(k, v);
  form.set("api_key", cfg.apiKey);
  form.set("signature", signature);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/${resource}/upload`, { method: "POST", body: form });
  const j = await r.json().catch(() => ({}));
  if (r.status === 403) throw new Error("Cloudinary: this API key isn't allowed to upload. In Cloudinary → Settings → API Keys, give this key upload (create) permission, or use a key with full access.");
  if (r.status === 401) throw new Error("Cloudinary: wrong API key or secret (check Cloud name, API key and API secret).");
  if (!r.ok || !j.secure_url) throw new Error("Cloudinary upload failed: " + (j.error?.message || r.status));
  return j.secure_url as string;
}
