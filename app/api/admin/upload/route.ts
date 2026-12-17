import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { adminRoute } from "@/lib/admin-api";
import { saveFile } from "@/lib/storage";
import { removeBackground } from "@/lib/cutout";

export const maxDuration = 60;

// mode=photo  -> optimised WebP product photo
// mode=tryon  -> background removed, transparent PNG (used on the try-on dummy + photo 3D viewer)
export const POST = adminRoute(async (req: NextRequest) => {
  const form = await req.formData();
  const file = form.get("file") as File | null;
  const mode = String(form.get("mode") || "photo");
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (file.size > 30 * 1024 * 1024) return NextResponse.json({ error: "Max 30 MB" }, { status: 400 });
  const input = Buffer.from(await file.arrayBuffer());
  if (mode === "model") {
    if (!/\.(glb)$/i.test(file.name)) return NextResponse.json({ error: "Please upload a .glb file" }, { status: 400 });
    return NextResponse.json({ url: await saveFile(input, "glb", "models") });
  }
  // one frame of a 360° / hero video (already cropped + encoded in the admin's browser)
  if (mode === "frame") {
    const webp = await sharp(input).resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    return NextResponse.json({ url: await saveFile(webp, "webp", "frames-" + String(form.get("set") || "misc").replace(/[^a-z0-9-]/gi, "").slice(0, 40)) });
  }
  if (mode === "tryon") {
    const png = await removeBackground(input);
    return NextResponse.json({ url: await saveFile(png, "png", "tryon") });
  }
  const webp = await sharp(input).rotate().resize({ width: 1600, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  return NextResponse.json({ url: await saveFile(webp, "webp", "products") });
});
