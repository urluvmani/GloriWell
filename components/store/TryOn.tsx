"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, RotateCcw } from "lucide-react";
import Mannequin, { BUST_ANCHORS, BUST_VB } from "./Mannequin";
import HandSVG, { HAND_VB, RING_ANCHOR, RING_W, WRIST, RingFingerOccluder } from "./HandSVG";
import type { TryOnKind } from "@/lib/catalog";

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

type Props = {
  kind: TryOnKind;
  image?: string; // transparent PNG of the piece
  adjust?: { scale?: number; x?: number; y?: number };
  className?: string;
  controls?: boolean;
  label?: string;
};

export default function TryOn({ kind, image, adjust, className = "", controls = true, label }: Props) {
  const [userScale, setUserScale] = useState(1);
  const s = (adjust?.scale || 1) * userScale;
  const dx = adjust?.x || 0, dy = adjust?.y || 0;
  const isHand = kind === "wrist" || kind === "finger";
  const vb = isHand ? HAND_VB : BUST_VB;

  const piece = (key: string, style: React.CSSProperties, flip = false) => (
    <motion.img
      key={key + image}
      src={image}
      alt=""
      draggable={false}
      initial={{ opacity: 0, y: -40, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 160, damping: 18 }}
      className="absolute pointer-events-none select-none drop-shadow-[0_6px_8px_rgba(60,40,20,0.25)]"
      style={{ ...style, transform: flip ? "scaleX(-1)" : undefined }}
    />
  );

  return (
    <div className={`relative ${className}`}>
      <div className="relative mx-auto rounded-[2rem] overflow-hidden bg-[radial-gradient(circle_at_50%_30%,#fbf7f1,#ece2d5_70%,#dfd2c1)]" style={{ aspectRatio: `${vb.w} / ${vb.h}` }}>
        <div className="absolute inset-0" style={{ transform: `translate(${dx}%, ${dy}%)` }}>
          {isHand ? <HandSVG className="absolute inset-0 w-full h-full" /> : <Mannequin className="absolute inset-0 w-full h-full" />}

          <AnimatePresence mode="popLayout">
            {image && kind === "neck" && piece("neck", {
              left: pct(BUST_ANCHORS.neck.x - (BUST_ANCHORS.neck.w * s) / 2, vb.w),
              top: pct(BUST_ANCHORS.neck.y - 22 * s, vb.h),
              width: pct(BUST_ANCHORS.neck.w * s, vb.w),
            })}
            {image && kind === "ears" && [BUST_ANCHORS.earL, BUST_ANCHORS.earR].map((a, i) =>
              piece("ear" + i, { left: pct(a.x - 14 * s, vb.w), top: pct(a.y - 5 * s, vb.h), width: pct(28 * s, vb.w) }, i === 0)
            )}
            {image && kind === "wrist" && piece("wrist", {
              left: pct(WRIST.x - (WRIST.w * s) / 2, vb.w),
              top: pct(WRIST.y - (WRIST.w * s * 0.47) / 2, vb.h),
              width: pct(WRIST.w * s, vb.w),
            })}
            {image && kind === "finger" && piece("finger", {
              left: pct(RING_ANCHOR.x - RING_W * s * 0.56, vb.w),
              top: pct(RING_ANCHOR.y - RING_W * s * 1.457 * 0.64, vb.h),
              width: pct(RING_W * s, vb.w),
              rotate: "-8deg",
              transformOrigin: "56% 64%",
            } as React.CSSProperties)}
          </AnimatePresence>
          {image && kind === "finger" && <RingFingerOccluder className="absolute inset-0 w-full h-full pointer-events-none" />}
        </div>
        {label && <span className="absolute top-4 left-4 text-[10px] font-bold tracking-[0.25em] uppercase bg-white/70 backdrop-blur px-3 py-1.5 rounded-full">{label}</span>}
        {!image && <p className="absolute inset-x-0 bottom-6 text-center text-sm text-muted">Tap a piece to try it on</p>}
      </div>
      {controls && image && (
        <div className="mt-3 flex items-center justify-center gap-2">
          <button aria-label="Smaller" onClick={() => setUserScale((v) => Math.max(0.6, v - 0.08))} className="w-9 h-9 rounded-full border border-sand grid place-items-center"><Minus size={14} /></button>
          <span className="text-xs text-muted w-16 text-center">Size {Math.round(userScale * 100)}%</span>
          <button aria-label="Bigger" onClick={() => setUserScale((v) => Math.min(1.6, v + 0.08))} className="w-9 h-9 rounded-full border border-sand grid place-items-center"><Plus size={14} /></button>
          <button aria-label="Reset" onClick={() => setUserScale(1)} className="w-9 h-9 rounded-full border border-sand grid place-items-center"><RotateCcw size={14} /></button>
        </div>
      )}
    </div>
  );
}
