import { put } from "@vercel/blob";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getCloudinaryConfig, uploadToCloudinary } from "./cloudinary";

/**
 * Saves a file and returns its URL:
 * 1. Cloudinary, when configured (.env or Admin → Settings → Cloudinary)
 * 2. Vercel Blob, when BLOB_READ_WRITE_TOKEN is set
 * 3. otherwise /public/uploads (local development only)
 */
export async function saveFile(buf: Buffer, ext: string, folder = "products"): Promise<string> {
  ext = ext.replace(/^\./, "");
  const cloud = await getCloudinaryConfig();
  if (cloud) return uploadToCloudinary(cloud, buf, ext, folder);
  const name = `${folder}/${Date.now()}-${crypto.randomBytes(5).toString("hex")}.${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(name, buf, { access: "public", addRandomSuffix: false });
    return blob.url;
  }
  if (process.env.VERCEL) {
    throw new Error("Uploads on Vercel need Cloudinary (Admin → Settings → Cloudinary) or BLOB_READ_WRITE_TOKEN.");
  }
  const full = path.join(process.cwd(), "public", "uploads", name);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buf);
  return `/uploads/${name}`;
}

export async function readFileAsBuffer(url: string): Promise<Buffer> {
  if (url.startsWith("http")) {
    const r = await fetch(url);
    return Buffer.from(await r.arrayBuffer());
  }
  const { readFile } = await import("fs/promises");
  return readFile(path.join(process.cwd(), "public", url));
}
