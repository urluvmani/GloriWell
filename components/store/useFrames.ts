"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Preloads an image sequence. The first frame loads first, then the rest spread
 * across the sequence (every 8th, every 4th, …) so scrubbing works before everything is in.
 */
export function useFrames(urls: string[], enabled = true) {
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const [loaded, setLoaded] = useState(0);

  useEffect(() => {
    if (!enabled || !urls.length) return;
    let cancelled = false;
    imgs.current = new Array(urls.length).fill(null);
    setLoaded(0);
    const order: number[] = [];
    const seen = new Set<number>();
    for (const step of [urls.length, 8, 4, 2, 1]) for (let i = 0; i < urls.length; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    let next = 0, count = 0;
    const loadOne = (): Promise<void> => {
      if (cancelled || next >= order.length) return Promise.resolve();
      const i = order[next++];
      return new Promise<void>((res) => {
        const im = new Image();
        im.decoding = "async";
        im.onload = () => { if (!cancelled) { imgs.current[i] = im; setLoaded(++count); } res(); };
        im.onerror = () => res();
        im.src = urls[i];
      }).then(loadOne);
    };
    loadOne().then(() => { for (let k = 0; k < 5; k++) loadOne(); });
    return () => { cancelled = true; };
  }, [urls, enabled]);

  /** Nearest loaded frame to i. */
  const get = useCallback((i: number) => {
    const a = imgs.current, n = a.length;
    if (!n) return null;
    i = ((Math.round(i) % n) + n) % n;
    for (let d = 0; d < n; d++) {
      const f = a[(i + d) % n] || a[(i - d + n) % n];
      if (f) return f;
    }
    return null;
  }, []);
  return { get, loaded, total: urls.length };
}

/** Draws an image into a canvas like object-fit (contain | cover), sized for the device pixel ratio. */
export function drawFit(canvas: HTMLCanvasElement, img: HTMLImageElement, fit: "contain" | "cover" = "contain") {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext("2d")!;
  const s = fit === "cover" ? Math.max(w / img.naturalWidth, h / img.naturalHeight) : Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}
