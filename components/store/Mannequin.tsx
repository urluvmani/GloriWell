import { useId } from "react";
// Head-to-chest display bust (viewBox 400 x 520). Anchor points are used by the virtual try-on.
export const BUST_VB = { w: 400, h: 520 };
export const BUST_ANCHORS = {
  neck: { x: 200, y: 256, w: 150 }, // necklace: top-centre of the image, rendered width
  earL: { x: 131, y: 158 },
  earR: { x: 269, y: 158 },
};

export default function Mannequin({ className }: { className?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 400 520" className={className} aria-hidden>
      <defs>
        <linearGradient id={u + "bust"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3dcc9" />
          <stop offset=".5" stopColor="#e8c4a8" />
          <stop offset="1" stopColor="#d4a786" />
        </linearGradient>
        <radialGradient id={u + "bustHi"} cx=".4" cy=".3" r=".6">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={u + "hair"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2a22" />
          <stop offset="1" stopColor="#1f1612" />
        </linearGradient>
      </defs>
      {/* shoulders + chest */}
      <path d="M160 248 C150 282 120 296 72 312 C34 326 14 360 10 420 L6 520 L394 520 L390 420 C386 360 366 326 328 312 C280 296 250 282 240 248 Z" fill={`url(#${u}bust)`} />
      <path d="M160 248 C150 282 120 296 72 312 C34 326 14 360 10 420 L6 520 L394 520 L390 420 C386 360 366 326 328 312 C280 296 250 282 240 248 Z" fill={`url(#${u}bustHi)`} />
      {/* collarbones */}
      <path d="M110 318 C140 312 168 318 190 330 M290 318 C260 312 232 318 210 330" stroke="#b9876a" strokeOpacity=".28" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M196 336 L200 344 L204 336" stroke="#b9876a" strokeOpacity=".25" strokeWidth="2" fill="none" />
      {/* neck */}
      <path d="M163 170 C166 210 162 238 142 268 L258 268 C238 238 234 210 237 170 Z" fill={`url(#${u}bust)`} />
      <path d="M170 240 C186 252 214 252 230 240" stroke="#b9876a" strokeOpacity=".22" strokeWidth="3" fill="none" />
      {/* ears */}
      <ellipse cx="131" cy="134" rx="11" ry="25" fill="#e2b799" />
      <ellipse cx="269" cy="134" rx="11" ry="25" fill="#e2b799" />
      <ellipse cx="133" cy="134" rx="5" ry="15" fill="#c99476" opacity=".45" />
      <ellipse cx="267" cy="134" rx="5" ry="15" fill="#c99476" opacity=".45" />
      {/* head */}
      <ellipse cx="200" cy="118" rx="70" ry="92" fill={`url(#${u}bust)`} />
      <ellipse cx="200" cy="118" rx="70" ry="92" fill={`url(#${u}bustHi)`} />
      {/* hair: sleek bun, ears visible */}
      <path d="M128 118 C122 52 160 22 200 22 C240 22 278 52 272 118 C262 84 240 62 200 60 C160 62 138 84 128 118Z" fill={`url(#${u}hair)`} />
      <ellipse cx="200" cy="22" rx="34" ry="22" fill={`url(#${u}hair)`} />
      {/* soft face hints */}
      <path d="M172 122 q10 6 20 0 M208 122 q10 6 20 0" stroke="#7a5442" strokeOpacity=".5" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M200 132 C198 146 196 152 202 156" stroke="#b9876a" strokeOpacity=".4" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M188 176 q12 7 24 0" stroke="#b46a5e" strokeOpacity=".55" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="166" cy="150" rx="14" ry="8" fill="#e79a8a" opacity=".15" />
      <ellipse cx="234" cy="150" rx="14" ry="8" fill="#e79a8a" opacity=".15" />
    </svg>
  );
}
