"use client";
import { useEffect, useRef, useState } from "react";
import { Hand, RotateCw } from "lucide-react";
import { drawFit, useFrames } from "./useFrames";

/**
 * 360° view from a turntable video's frames. Drag / swipe to turn it, it also turns
 * as the page scrolls, and spins slowly on its own until the customer touches it.
 */
export default function SpinViewer({ frames, alt }: { frames: string[]; alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const { get, loaded, total } = useFrames(frames);
  const pos = useRef(0);          // current frame (float)
  const target = useRef(0);       // frame we ease towards
  const touched = useRef(0);      // time of last touch; auto-spin resumes 4s later
  const [hint, setHint] = useState(true);
  const drag = useRef<{ x: number; t: number } | null>(null);

  // render loop: ease towards target, auto-spin until touched
  useEffect(() => {
    let raf = 0, last = performance.now(), drawn = -1;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (t: number) => {
      const dt = Math.min(64, t - last); last = t;
      if (t - touched.current > 4000 && !drag.current && !reduce) target.current += dt * (total / 7000); // one turn ≈ 7s
      pos.current += (target.current - pos.current) * Math.min(1, dt / 90);
      const f = Math.round(pos.current);
      const img = get(f);
      if (img && canvas.current && (f !== drawn || canvas.current.width === 0)) { drawFit(canvas.current, img); drawn = f; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onResize = () => { drawn = -1; };
    addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", onResize); };
  }, [get, total]);

  // turn with page scroll while visible
  useEffect(() => {
    let lastY = scrollY;
    const onScroll = () => {
      const r = box.current?.getBoundingClientRect();
      const dy = scrollY - lastY; lastY = scrollY;
      if (r && r.bottom > 0 && r.top < innerHeight) target.current += dy * (total / 900);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [total]);

  // drag / swipe
  const onDown = (e: React.PointerEvent) => {
    touched.current = performance.now(); setHint(false);
    drag.current = { x: e.clientX, t: target.current };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !box.current) return;
    const w = box.current.clientWidth;
    target.current = drag.current.t - ((e.clientX - drag.current.x) / w) * total * 0.9;
  };
  const onUp = () => { drag.current = null; touched.current = performance.now(); };

  const pct = total ? Math.round((loaded / total) * 100) : 0;
  return (
    <div ref={box} className="absolute inset-0 select-none" style={{ touchAction: "pan-y" }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <canvas ref={canvas} role="img" aria-label={`${alt}, 360° view`} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {pct < 100 && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 w-28 h-1 rounded-full bg-ink/10 overflow-hidden">
          <div className="h-full bg-ink/50 transition-[width]" style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className={`pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-cream/85 backdrop-blur px-4 py-2 text-[11px] font-semibold tracking-wider uppercase transition-opacity duration-500 ${hint ? "opacity-100" : "opacity-0"}`}>
        <Hand size={14} /> Drag to turn <RotateCw size={13} className="opacity-60" />
      </div>
    </div>
  );
}
