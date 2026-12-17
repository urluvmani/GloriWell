"use client";
/**
 * Pulls evenly spaced frames out of a video file right in the admin's browser (no ffmpeg needed,
 * so it works on Vercel). Each frame is cropped/zoomed and encoded to WebP (JPEG where WebP encoding isn't supported).
 */
export type Crop = { zoom: number; cx: number; cy: number; aspect: number | null }; // cx/cy = centre 0..1, aspect = w/h or null to keep the video's

export function loadVideo(src: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous";
    v.onloadeddata = () => resolve(v);
    v.onerror = () => reject(new Error("This video format can't be read by the browser. Please use MP4 (H.264)."));
    v.src = src;
  });
}

export function seek(v: HTMLVideoElement, t: number) {
  return new Promise<void>((resolve) => {
    const done = () => { v.removeEventListener("seeked", done); resolve(); };
    v.addEventListener("seeked", done);
    v.currentTime = Math.min(Math.max(0, t), Math.max(0, v.duration - 0.001));
  });
}

/** Source rectangle in video pixels for a crop. */
export function cropRect(vw: number, vh: number, c: Crop) {
  const aspect = c.aspect ?? vw / vh;
  let w = vw, h = vw / aspect;
  if (h > vh) { h = vh; w = vh * aspect; }
  w /= c.zoom; h /= c.zoom;
  const x = Math.min(Math.max(0, c.cx * vw - w / 2), vw - w);
  const y = Math.min(Math.max(0, c.cy * vh - h / 2), vh - h);
  return { x, y, w, h };
}

function toBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => {
      if (b && b.type === "image/webp") return resolve(b);
      canvas.toBlob((j) => resolve(j!), "image/jpeg", 0.88);
    }, "image/webp", 0.86);
  });
}

export async function extractFrames(
  v: HTMLVideoElement,
  o: { count: number; start: number; end: number; maxW: number; crop: Crop; onProgress?: (n: number) => void }
) {
  const r = cropRect(v.videoWidth, v.videoHeight, o.crop);
  const scale = Math.min(1, o.maxW / r.w);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(r.w * scale); canvas.height = Math.round(r.h * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  const blobs: Blob[] = [];
  for (let i = 0; i < o.count; i++) {
    await seek(v, o.start + ((o.end - o.start) * i) / o.count);
    ctx.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, canvas.width, canvas.height);
    blobs.push(await toBlob(canvas));
    o.onProgress?.(i + 1);
  }
  return { blobs, width: canvas.width, height: canvas.height };
}

/** Uploads frames (4 at a time) and returns their URLs in order. */
export async function uploadFrames(blobs: Blob[], set: string, onProgress?: (n: number) => void) {
  const urls: string[] = new Array(blobs.length);
  let next = 0, done = 0;
  const worker = async () => {
    while (next < blobs.length) {
      const i = next++;
      const fd = new FormData();
      fd.set("file", new File([blobs[i]], `f${i}.${blobs[i].type === "image/webp" ? "webp" : "jpg"}`, { type: blobs[i].type }));
      fd.set("mode", "frame"); fd.set("set", set);
      const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Upload failed");
      urls[i] = j.url;
      onProgress?.(++done);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return urls;
}
