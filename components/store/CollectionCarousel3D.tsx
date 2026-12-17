"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";

type Item = { slug: string; name: string; tagline: string; image: string };

/** A ring of collection cards that turns in 3D as you scroll. */
export default function CollectionCarousel3D({ items }: { items: Item[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [r, setR] = useState(420);
  useEffect(() => {
    const m = () => setR(window.innerWidth < 640 ? 230 : window.innerWidth < 1024 ? 340 : 460);
    m(); window.addEventListener("resize", m);
    return () => window.removeEventListener("resize", m);
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.4 });
  const step = 360 / items.length;
  const rot = useTransform(p, [0, 1], [8, -(step * (items.length - 1)) - 8]);
  const titleY = useTransform(p, [0, 1], [0, -40]);

  return (
    <section ref={ref} className="relative" style={{ height: `${items.length * 70 + 60}vh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden flex flex-col items-center justify-center">
        <motion.div style={{ y: titleY }} className="text-center mb-6 sm:mb-10 px-6">
          <p className="eyebrow mb-2">Five worlds of shine</p>
          <h2 className="font-display text-5xl sm:text-6xl">Shop by <span className="italic text-gold">collection</span></h2>
        </motion.div>
        <div className="relative w-full h-[56svh] sm:h-[58vh] [perspective:1200px]">
          <motion.div style={{ rotateY: rot, transformStyle: "preserve-3d" }} className="absolute left-1/2 top-1/2 w-0 h-0">
            {items.map((c, i) => (
              <div
                key={c.slug}
                className="absolute [backface-visibility:hidden]"
                style={{ transform: `rotateY(${i * step}deg) translateZ(${r}px)`, width: r < 300 ? 210 : 280, height: r < 300 ? 290 : 380, left: r < 300 ? -105 : -140, top: r < 300 ? -145 : -190 }}
              >
                <Link href={`/collections/${c.slug}`} className="group block w-full h-full relative rounded-[1.6rem] overflow-hidden shadow-[0_30px_60px_-20px_rgba(60,40,20,.35)]">
                  <Image src={c.image} alt={c.name} fill sizes="280px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                    <p className="text-[10px] tracking-[0.3em] uppercase opacity-80">0{i + 1}</p>
                    <p className="font-display text-3xl">{c.name}</p>
                    <p className="text-xs opacity-80 mt-1">{c.tagline}</p>
                  </div>
                </Link>
              </div>
            ))}
          </motion.div>
        </div>
        <p className="mt-6 text-xs text-muted tracking-widest uppercase">Keep scrolling · tap a collection</p>
      </div>
    </section>
  );
}
