"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useSpring, type MotionValue } from "framer-motion";
import HandSVG, { HAND_VB, HAND_RING_SRC } from "./HandSVG";
import { formatPKR } from "@/lib/catalog";

type Props = { ringSrc?: string; productSlug?: string; productTitle?: string; price?: number };

// Studio ring photo (transparent bg, 1400x1023). The flying ring lands so that its stones line up
// exactly with the stones in the "hand wearing the ring" photo, then that photo takes over.
const RING_SRC = "/hero/ring-studio.webp";
const RING_ASPECT = 1023 / 1400;                 // h / w
const ALIGN = { x: 733 / 1400, y: 278 / 1023 };  // midpoint between the big left stone and the right stone
const ON_HAND = { x: 397, y: 629, w: 139.5, rot: -6.5 }; // same point in hand-photo pixels, ring width there, tilt
const RING_ON_FINGER_W = ON_HAND.w / HAND_VB.w;

function Caption({ p, range, children }: { p: MotionValue<number>; range: [number, number, number, number]; children: React.ReactNode }) {
  const opacity = useTransform(p, range, [0, 1, 1, 0]);
  const y = useTransform(p, range, [30, 0, 0, -30]);
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-x-0 top-[9vh] sm:top-[12vh] text-center px-6 pointer-events-none">
      {children}
    </motion.div>
  );
}

export default function HeroRing({ productSlug, productTitle, price }: Props) {
  const section = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 360, h: 576, vw: 390, vh: 800 });

  useEffect(() => {
    const measure = () => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const h = Math.min(vh * 0.74, (vw * 0.92 * HAND_VB.h) / HAND_VB.w, 720);
      setBox({ w: (h * HAND_VB.w) / HAND_VB.h, h, vw, vh });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.35, restDelta: 0.0005 });

  // geometry: ring anchor relative to the stage centre (px)
  const ax = (ON_HAND.x / HAND_VB.w - 0.5) * box.w;
  const ay = (ON_HAND.y / HAND_VB.h - 0.5) * box.h;
  // ring at the start: ~60% of a phone screen, max 380px, rendered at that size and scaled DOWN onto the finger
  const START_SCALE = Math.min(box.vw * 0.6, 380) / (box.w * RING_ON_FINGER_W);
  const ringW = box.w * RING_ON_FINGER_W * START_SCALE; // element is rendered big and scaled DOWN (stays sharp)

  // stage 1: ring floats & turns in 3D. stage 2: hand rises, ring flies onto the finger. stage 3: hand shows the ring.
  const handY = useTransform(p, [0.12, 0.45], [box.vh * 0.85, 0]);
  // start: ring's visual centre at the stage centre (a little high)
  const cx = (0.5 - ALIGN.x) * ringW, cy = (0.5 - ALIGN.y) * ringW * RING_ASPECT;
  const ringX = useTransform(p, [0.2, 0.5], [-ax - cx, 0]);
  const ringY = useTransform(p, [0.2, 0.5], [-ay - cy - box.h * 0.08, 0]);
  const ringScale = useTransform(p, [0, 0.2, 0.38, 0.5], [0.94, 1, 2.2 / START_SCALE, 1 / START_SCALE]);
  const ringRotY = useTransform(p, [0, 0.2, 0.4, 0.5], [-24, 20, 6, 0]);
  const ringRotX = useTransform(p, [0, 0.2, 0.5], [10, -4, 0]);
  const ringRotZ = useTransform(p, [0, 0.2, 0.5], [-6, 4, ON_HAND.rot]);
  // as it lands, the real "ring on the hand" photo takes over
  const ringOpacity = useTransform(p, [0.5, 0.545], [1, 0]);
  const worn = useTransform(p, [0.47, 0.52], [0, 1]);
  // while it lands, the lower band slides out of sight behind the finger: a mask cut along the stones' tilt
  // (196deg ≈ parallel to the stones; 40% ≈ just under the stones) so only the top of the ring is left, like the photo
  const cut = useTransform(p, [0.36, 0.47], [115, 40]);
  const bandMask = useTransform(cut, (c) => `linear-gradient(196deg, #000 ${c}%, transparent ${c + 7}%)`);
  const desktop = box.vw > 1000;
  const Z = desktop ? 1.75 : 1.6; // "show" zoom onto the ring
  const groupScale = useTransform(p, [0.6, 0.88], [1, Z]);
  const groupRot = useTransform(p, [0.6, 0.88], [0, -6]);
  const groupRotY = useTransform(p, [0.6, 0.88], [0, 12]);
  const groupX = useTransform(p, [0.6, 0.88], [0, -ax * Z + (desktop ? box.vw * 0.16 : 0)]);
  const groupY = useTransform(p, [0.6, 0.88], [0, -ay * Z - (desktop ? 0 : box.vh * 0.1)]);
  const sweep = useTransform(p, [0.64, 0.9], ["-120%", "220%"]);
  const introSweep = useTransform(p, [0, 0.2], ["-120%", "300%"]);
  const glow = useTransform(p, [0.55, 0.7, 1], [0, 0.9, 0.6]);
  const bgShift = useTransform(p, [0, 1], ["0%", "-12%"]);
  const scrollHint = useTransform(p, [0, 0.06], [1, 0]);

  return (
    <section ref={section} className="relative h-[420vh] -mt-16 sm:-mt-16">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* background */}
        <motion.div style={{ y: bgShift }} className="absolute inset-0 -bottom-[15%] bg-[radial-gradient(ellipse_at_50%_35%,#fbf7f1_0%,#f1e9df_45%,#e6dccf_100%)]" />
        <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-[120vmin] h-[120vmin] rounded-full border border-gold/15" style={{ animation: "spin-slow 60s linear infinite" }} />
        <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-[86vmin] h-[86vmin] rounded-full border border-dashed border-gold/20" style={{ animation: "spin-slow 90s linear infinite reverse" }} />

        <Caption p={p} range={[-0.1, 0, 0.12, 0.2]}>
          <p className="eyebrow mb-3">The Celeste Collection</p>
          <h1 className="font-display text-[13vw] sm:text-7xl lg:text-8xl leading-[0.9]">Wear your <span className="italic text-lilac">glow</span></h1>
        </Caption>
        <Caption p={p} range={[0.24, 0.32, 0.46, 0.54]}>
          <p className="eyebrow mb-3">Made to be worn</p>
          <h2 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.95]">Slip it <span className="italic">on</span></h2>
        </Caption>
        <motion.div style={{ opacity: useTransform(p, [0.66, 0.76], [0, 1]), y: useTransform(p, [0.66, 0.76], [30, 0]) }}
          className="absolute z-20 inset-x-0 bottom-[5vh] lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:left-[8vw] lg:right-auto lg:max-w-md px-6 text-center lg:text-left">
          <p className="eyebrow mb-3">Hero piece</p>
          <h2 className="font-display text-4xl sm:text-6xl leading-[0.95]">{productTitle || "Celeste Starlight Ring"}</h2>
          <p className="hidden sm:block mt-4 text-ink-2 max-w-sm">Lavender stones scattered like a little constellation, set on an open adjustable band.</p>
          <div className="mt-5 flex items-center justify-center lg:justify-start gap-4">
            {price ? <span className="font-semibold">{formatPKR(price)}</span> : null}
            <Link href={productSlug ? `/products/${productSlug}` : "/collections/rings"} className="btn btn-dark pointer-events-auto">Shop the ring</Link>
          </div>
        </motion.div>

        {/* stage */}
        <div className="absolute inset-0 flex items-center justify-center [perspective:1400px]">
          <motion.div ref={stage} style={{ width: box.w, height: box.h, scale: groupScale, rotate: groupRot, rotateY: groupRotY, x: groupX, y: groupY }} className="relative mt-[8vh] [transform-style:preserve-3d]">
            <motion.div style={{ y: handY }} className="absolute inset-0 will-change-transform">
              <HandSVG className="w-full h-full" />
            </motion.div>

            {/* the studio ring that flies onto the finger */}
            <motion.div
              style={{
                width: ringW, left: (ON_HAND.x / HAND_VB.w) * box.w - ringW * ALIGN.x, top: (ON_HAND.y / HAND_VB.h) * box.h - ringW * RING_ASPECT * ALIGN.y,
                transformOrigin: `${ALIGN.x * 100}% ${ALIGN.y * 100}%`, opacity: ringOpacity,
                x: ringX, y: ringY, scale: ringScale, rotateY: ringRotY, rotateX: ringRotX, rotate: ringRotZ,
              }}
              className="absolute will-change-transform z-[1]"
            >
              <motion.div className="relative" style={{ animation: "floaty 6s ease-in-out infinite", WebkitMaskImage: bandMask, maskImage: bandMask }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={RING_SRC} alt={productTitle || "GloriWell ring"} className="w-full h-auto select-none" draggable={false} fetchPriority="high" />
                <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ WebkitMaskImage: `url(${RING_SRC})`, maskImage: `url(${RING_SRC})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
                  <motion.div style={{ x: introSweep }} className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                </div>
              </motion.div>
            </motion.div>

            {/* the same hand, now wearing the real ring (pixel-aligned) */}
            <motion.div style={{ opacity: worn, y: handY }} className="absolute inset-0 pointer-events-none z-[3]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HAND_RING_SRC} alt="" aria-hidden draggable={false} className="w-full h-full object-contain select-none"
                style={{ WebkitMaskImage: "linear-gradient(to bottom,#000 82%,transparent 99%)", maskImage: "linear-gradient(to bottom,#000 82%,transparent 99%)" }} />
              {/* soft light passing over the ring */}
              <div className="absolute overflow-hidden rounded-full" style={{ left: `${((ON_HAND.x - 85) / HAND_VB.w) * 100}%`, top: `${((ON_HAND.y - 45) / HAND_VB.h) * 100}%`, width: `${(170 / HAND_VB.w) * 100}%`, height: `${(90 / HAND_VB.h) * 100}%` }}>
                <motion.div style={{ x: sweep }} className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent mix-blend-overlay" />
              </div>
            </motion.div>

            {/* sparkles */}
            {[[18, 22], [78, 14], [86, 52], [10, 60], [60, 8]].map(([l, t], i) => (
              <motion.span key={i} style={{ left: `${l}%`, top: `${t}%`, opacity: glow }} className="absolute text-gold text-xl pointer-events-none">
                <span className="block" style={{ animation: `sparkle ${2.4 + i * 0.4}s ease-in-out ${i * 0.3}s infinite` }}>✦</span>
              </motion.span>
            ))}
          </motion.div>
        </div>

        <motion.div style={{ opacity: scrollHint }} className="absolute bottom-6 inset-x-0 flex flex-col items-center gap-2 text-[11px] tracking-[0.3em] uppercase text-muted">
          Scroll
          <span className="w-px h-10 bg-gradient-to-b from-muted to-transparent" />
        </motion.div>
      </div>
    </section>
  );
}
