"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent } from "framer-motion";
import { formatPKR } from "@/lib/catalog";
import { drawFit, useFrames } from "./useFrames";

type Props = { frames: string[]; width: number; height: number; productSlug?: string; productTitle?: string; price?: number };

/** Home hero made from the admin's "ring on hand" video: the video plays forwards/backwards as you scroll. */
export default function HeroFrames({ frames, width, height, productSlug, productTitle, price }: Props) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { get, loaded, total } = useFrames(frames);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3, restDelta: 0.0002 });
  const last = useRef(-1);

  const paint = (v: number) => {
    const f = Math.min(total - 1, Math.max(0, Math.round(v * (total - 1))));
    const img = get(f);
    if (img && canvas.current) { drawFit(canvas.current, img, "cover"); last.current = f; }
  };
  useMotionValueEvent(p, "change", (v) => { const n = Math.min(1, v / 0.92); if (Math.round(n * (total - 1)) !== last.current) paint(n); });
  useEffect(() => { paint(Math.min(1, p.get() / 0.92)); }, [loaded > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const r = () => { last.current = -1; paint(Math.min(1, p.get() / 0.92)); };
    addEventListener("resize", r); return () => removeEventListener("resize", r);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const intro = useTransform(p, [0, 0.12, 0.2], [1, 1, 0]);
  const introY = useTransform(p, [0, 0.2], [0, -40]);
  const outro = useTransform(p, [0.72, 0.84], [0, 1]);
  const outroY = useTransform(p, [0.72, 0.84], [30, 0]);
  const scale = useTransform(p, [0, 1], [1.06, 1]);
  const hint = useTransform(p, [0, 0.05], [1, 0]);
  const aspect = width && height ? width / height : 9 / 16;

  return (
    <section ref={section} className="relative h-[400vh] -mt-16">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#fbf7f1_0%,#f1e9df_45%,#e6dccf_100%)]">
        {/* video frames: full-bleed on phones, a tall framed panel on desktop */}
        <motion.div style={{ scale, ["--ar" as string]: aspect }}
          className="absolute inset-0 lg:[aspect-ratio:var(--ar)] lg:inset-auto lg:right-[7vw] lg:top-[calc(50%+2rem)] lg:-translate-y-1/2 lg:h-[78vh] lg:rounded-[2.5rem] overflow-hidden lg:shadow-[0_40px_80px_-30px_rgba(60,40,20,0.35)] will-change-transform">
          <canvas ref={canvas} className="w-full h-full" aria-hidden />
          {!loaded && frames[0] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={frames[0]} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        </motion.div>
        <div className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-[#f3ebe1] via-[#f3ebe1]/70 to-transparent lg:hidden pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-[30%] bg-gradient-to-b from-[#f3ebe1]/90 to-transparent lg:hidden pointer-events-none" />

        <motion.div style={{ opacity: intro, y: introY }} className="absolute z-10 inset-x-0 top-[13vh] lg:top-1/2 lg:-translate-y-1/2 lg:left-[8vw] lg:right-auto lg:max-w-xl px-6 text-center lg:text-left pointer-events-none">
          <p className="eyebrow mb-3">The Celeste Collection</p>
          <h1 className="font-display text-[13vw] sm:text-7xl lg:text-8xl leading-[0.9]">Wear your <span className="italic text-lilac">glow</span></h1>
        </motion.div>

        <motion.div style={{ opacity: outro, y: outroY }} className="absolute z-10 inset-x-0 bottom-[6vh] lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:left-[8vw] lg:right-auto lg:max-w-md px-6 text-center lg:text-left">
          <p className="eyebrow mb-3">Hero piece</p>
          <h2 className="font-display text-4xl sm:text-6xl leading-[0.95]">{productTitle || "Celeste Starlight Ring"}</h2>
          <div className="mt-5 flex items-center justify-center lg:justify-start gap-4">
            {price ? <span className="font-semibold">{formatPKR(price)}</span> : null}
            <Link href={productSlug ? `/products/${productSlug}` : "/collections/rings"} className="btn btn-dark">Shop the ring</Link>
          </div>
        </motion.div>

        <motion.div style={{ opacity: hint }} className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-[11px] tracking-[0.3em] uppercase text-ink-2">
          Scroll
        </motion.div>
      </div>
    </section>
  );
}
