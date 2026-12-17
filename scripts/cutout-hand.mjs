// Cuts the hand photo out of its plain wall background. Seeds only from the top/left/right edges
// (the arm touches the bottom edge). Usage: node scripts/cutout-hand.mjs in.jpg out.webp left top width height
import sharp from "sharp";
const [,, input, output, L, T, CW, CH] = process.argv;
const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const at = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
// background colour estimate from the top rows
let s = [0, 0, 0], n = 0;
for (let y = 0; y < 40; y++) for (let x = 0; x < W; x += 5) { const c = at(y * W + x); s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; n++; }
const bgc = s.map((v) => v / n);
// background = low saturation & close in hue to the wall; skin is much warmer (r - b large)
const isBgLike = (i) => { const [r, g, b] = at(i); const warm = r - b, wallWarm = bgc[0] - bgc[2]; return warm - wallWarm < 18 && r > 150; };
const bg = new Uint8Array(W * H), q = [];
const TOL = Number(process.env.TOL || 9);
const diff = (a, b) => Math.abs(data[a * 4] - data[b * 4]) + Math.abs(data[a * 4 + 1] - data[b * 4 + 1]) + Math.abs(data[a * 4 + 2] - data[b * 4 + 2]);
const push = (x, y, from = -1) => { const i = y * W + x; if (!bg[i] && isBgLike(i) && (from < 0 || diff(from, i) <= TOL)) { bg[i] = 1; q.push(i); } };
for (let x = 0; x < W; x++) push(x, 0);
for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
for (let x = 0; x < W; x++) push(x, H - 1);
while (q.length) {
  const i = q.pop(), x = i % W, y = (i / W) | 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    push(nx, ny, i);
  }
}
const a = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) a[i] = bg[i] ? 0 : 1;
for (let p = 0; p < 3; p++) { const b = Float32Array.from(a); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; a[i] = (b[i] * 4 + b[i - 1] + b[i + 1] + b[i - W] + b[i + W]) / 8; } }
for (let i = 0; i < W * H; i++) data[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, (a[i] - 0.15) * 1.4)) * 255);
let img = sharp(data, { raw: { width: W, height: H, channels: 4 } });
if (L) img = img.extract({ left: +L, top: +T, width: +CW, height: +CH });
await img.webp({ quality: 90, alphaQuality: 100 }).toFile(output);
console.log("saved", output);
