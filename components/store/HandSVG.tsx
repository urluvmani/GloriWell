// Real hand photo (back of the left hand, fingers up), background removed: public/hero/hand.webp
// All coordinates below are in the photo's pixels (1020 x 1680).
export const HAND_SRC = "/hero/hand.webp";
export const HAND_VB = { w: 1020, h: 1680 };
/** Same photo with the real ring worn (public/hero/hand-ring.webp), pixel-aligned with HAND_SRC. */
export const HAND_RING_SRC = "/hero/hand-ring.webp";
export const RING_ANCHOR = { x: 400, y: 595 }; // ring finger, between knuckle and web
export const RING_W = 220; // ring width on the finger
export const WRIST = { x: 460, y: 1240, w: 440 };
const FINGER_HALF = 60;

const fade = "linear-gradient(to bottom, #000 82%, transparent 99%)";

export default function HandSVG({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={HAND_SRC}
      alt=""
      aria-hidden
      draggable={false}
      className={`${className ?? ""} object-contain select-none pointer-events-none`}
      style={{ WebkitMaskImage: fade, maskImage: fade }}
    />
  );
}

/** The ring finger only, drawn over the ring to hide the back of the band so it looks worn. */
export function RingFingerOccluder({ className, x = RING_ANCHOR.x, top = RING_ANCHOR.y + 45, bottom = RING_ANCHOR.y + 115, half = FINGER_HALF }:
  { className?: string; x?: number; top?: number; bottom?: number; half?: number }) {
  const clip = `inset(${(top / HAND_VB.h) * 100}% ${((HAND_VB.w - x - half) / HAND_VB.w) * 100}% ${((HAND_VB.h - bottom) / HAND_VB.h) * 100}% ${((x - half) / HAND_VB.w) * 100}% round 30%)`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={HAND_SRC} alt="" aria-hidden draggable={false} className={`${className ?? ""} object-contain pointer-events-none`} style={{ clipPath: clip, WebkitClipPath: clip }} />
  );
}
