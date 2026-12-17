/**
 * AI image -> 3D model pipeline.
 * Provider: Meshy (https://www.meshy.ai) — set MESHY_API_KEY in .env.
 * Without a key, products automatically use the built-in "photo 3D" viewer (depth-layered turntable).
 */
import { dbConnect } from "./db";
import { Product } from "./models";
import { readFileAsBuffer, saveFile } from "./storage";

const API = "https://api.meshy.ai/openapi/v1/image-to-3d";

export const ai3dEnabled = () => !!process.env.MESHY_API_KEY;

async function toDataUri(url: string) {
  if (url.startsWith("http") && !url.includes("localhost")) return url; // public URL works directly
  const buf = await readFileAsBuffer(url);
  const ext = url.split(".").pop()?.toLowerCase();
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

export async function start3dGeneration(productId: string) {
  await dbConnect();
  const p: any = await Product.findById(productId);
  if (!p) throw new Error("Product not found");
  const src = p.tryOnImage || p.images?.[0];
  if (!src) throw new Error("Product has no image");
  if (!ai3dEnabled()) {
    p.model3d = { status: "none", provider: "", taskId: "", url: "", progress: 0, error: "MESHY_API_KEY not set — using photo 3D viewer." };
    await p.save();
    return p.model3d;
  }
  const res = await fetch(API, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.MESHY_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      image_url: await toDataUri(src),
      ai_model: "latest",
      should_texture: true,
      enable_pbr: true,
      should_remesh: true,
      target_polycount: 60000,
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    p.model3d = { status: "failed", provider: "meshy", taskId: "", url: "", progress: 0, error: json?.message || "Meshy error" };
  } else {
    p.model3d = { status: "processing", provider: "meshy", taskId: json.result, url: "", progress: 0, error: "" };
  }
  await p.save();
  return p.model3d;
}

/** Polls the provider; when done, downloads the GLB into our own storage (provider links expire). */
export async function check3dGeneration(productId: string) {
  await dbConnect();
  const p: any = await Product.findById(productId);
  if (!p || p.model3d?.status !== "processing" || !p.model3d.taskId) return p?.model3d;
  const res = await fetch(`${API}/${p.model3d.taskId}`, {
    headers: { Authorization: `Bearer ${process.env.MESHY_API_KEY}` },
    cache: "no-store",
  });
  const t = await res.json();
  if (t.status === "SUCCEEDED" && t.model_urls?.glb) {
    const glb = Buffer.from(await (await fetch(t.model_urls.glb)).arrayBuffer());
    const url = await saveFile(glb, "glb", "models");
    p.model3d = { ...p.model3d.toObject?.() ?? p.model3d, status: "ready", url, progress: 100 };
  } else if (t.status === "FAILED" || t.status === "CANCELED" || t.status === "EXPIRED") {
    p.model3d = { ...p.model3d.toObject?.() ?? p.model3d, status: "failed", error: t.task_error?.message || t.status };
  } else {
    p.model3d.progress = t.progress ?? p.model3d.progress;
  }
  await p.save();
  return p.model3d;
}
