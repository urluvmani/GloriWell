"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform, animate } from "framer-motion";
import { Move3d } from "lucide-react";

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & Record<string, unknown>;
    }
  }
}

/** Real 3D model (GLB from the AI pipeline) — drag/pinch to view from every side, AR on phones. */
function ModelViewer({ src, poster, alt }: { src: string; poster?: string; alt: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { import("@google/model-viewer").then(() => setReady(true)); }, []);
  if (!ready) return <div className="w-full h-full grid place-items-center text-sm text-muted">Loading 3D…</div>;
  return (
    <model-viewer
      src={src}
      poster={poster}
      alt={alt}
      camera-controls=""
      auto-rotate=""
      auto-rotate-delay="0"
      rotation-per-second="24deg"
      shadow-intensity="0.8"
      exposure="1.1"
      environment-image="neutral"
      interaction-prompt="auto"
      ar=""
      ar-modes="webxr scene-viewer quick-look"
      touch-action="pan-y"
      style={{ width: "100%", height: "100%", background: "transparent" }}
    />
  );
}

/**
 * Photo 3D turntable: the product cut-out is stacked in depth layers to give it real thickness,
 * then it turns with your finger/mouse AND with page scroll. Used until an AI 3D model is ready.
 */
function PhotoTurntable({ src, alt }: { src: string; alt: string }) {
  const drag = useMotionValue(0);
  const tilt = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollRot = useTransform(scrollY, (v) => v * 0.35);
  const auto = useMotionValue(0);
  const rotY = useSpring(useTransform([drag, scrollRot, auto] as never, ([d, s, a]: number[]) => d + s + a), { stiffness: 140, damping: 22 });
  const rotX = useSpring(tilt, { stiffness: 140, damping: 22 });
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const LAYERS = 10;

  useEffect(() => {
    const c = animate(auto, [0, 360], { duration: 18, repeat: Infinity, ease: "linear" });
    return () => c.stop();
  }, [auto]);

  return (
    <div
      className="w-full h-full [perspective:1100px] cursor-grab active:cursor-grabbing touch-pan-y select-none"
      onPointerDown={(e) => { dragging.current = true; last.current = { x: e.clientX, y: e.clientY }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => {
        if (!dragging.current) return;
        drag.set(drag.get() + (e.clientX - last.current.x) * 0.6);
        tilt.set(Math.max(-35, Math.min(35, tilt.get() - (e.clientY - last.current.y) * 0.3)));
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => { dragging.current = false; }}
      onPointerCancel={() => { dragging.current = false; }}
    >
      <motion.div style={{ rotateY: rotY, rotateX: rotX }} className="relative w-full h-full [transform-style:preserve-3d] will-change-transform">
        {Array.from({ length: LAYERS }).map((_, i) => {
          const z = (i - (LAYERS - 1) / 2) * 1.6;
          const edge = i !== 0 && i !== LAYERS - 1;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={src}
              alt={i === LAYERS - 1 ? alt : ""}
              draggable={false}
              className="absolute inset-[12%] w-[76%] h-[76%] object-contain pointer-events-none"
              style={{ transform: `translateZ(${z}px)`, filter: edge ? "brightness(.82) saturate(.9)" : undefined }}
            />
          );
        })}
      </motion.div>
    </div>
  );
}

export default function Viewer3D({ modelUrl, image, alt }: { modelUrl?: string; image: string; alt: string }) {
  return (
    <div className="relative w-full h-full">
      {modelUrl ? <ModelViewer src={modelUrl} alt={alt} /> : <PhotoTurntable src={image} alt={alt} />}
      <span className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 text-[11px] tracking-widest uppercase bg-white/70 backdrop-blur px-3 py-1.5 rounded-full pointer-events-none">
        <Move3d size={14} /> Drag to turn {modelUrl ? "· pinch to zoom" : "· scroll to spin"}
      </span>
    </div>
  );
}
