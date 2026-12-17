import { NextRequest, NextResponse } from "next/server";
import { adminRoute } from "@/lib/admin-api";
import { Product } from "@/lib/models";
import { check3dGeneration, start3dGeneration, ai3dEnabled } from "@/lib/ai3d";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  const id = (await params).id;
  const m = await check3dGeneration(id);
  return NextResponse.json({ ...(m?.toObject?.() ?? m), enabled: ai3dEnabled() });
});

export const POST = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  const m = await start3dGeneration((await params).id);
  return NextResponse.json({ ...(m?.toObject?.() ?? m), enabled: ai3dEnabled() });
});

// Remove the 3D model (falls back to photo 3D)
export const DELETE = adminRoute(async (_: NextRequest, { params }: Ctx) => {
  await Product.findByIdAndUpdate((await params).id, { model3d: { status: "none", url: "", taskId: "", progress: 0, error: "" } });
  return NextResponse.json({ ok: true });
});

// Manually attach your own .glb model (uploaded via /api/admin/upload?mode=model)
export const PATCH = adminRoute(async (req: NextRequest, { params }: Ctx) => {
  const { url } = await req.json();
  await Product.findByIdAndUpdate((await params).id, { model3d: { status: "ready", provider: "upload", url: String(url).slice(0, 500), taskId: "", progress: 100, error: "" } });
  return NextResponse.json({ ok: true });
});
