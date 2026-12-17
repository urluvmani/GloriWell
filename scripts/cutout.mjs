// Background remover for product photos on plain light backgrounds (magic-wand flood fill from edges).
import sharp from 'sharp';
const [,, input, output, tolArg] = process.argv;
const TOL = Number(tolArg || 7);
const img = sharp(input);
const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const idx = (x, y) => (y * W + x) * 4;
const bg = new Uint8Array(W * H);
const q = [];
const push = (x, y) => { const i = y * W + x; if (!bg[i]) { bg[i] = 1; q.push(i); } };
for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
const sat = (i) => { const r = data[i*4], g = data[i*4+1], b = data[i*4+2]; return Math.max(r,g,b) - Math.min(r,g,b); };
while (q.length) {
  const i = q.pop(); const x = i % W, y = (i / W) | 0;
  const p = i * 4;
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    const n = ny * W + nx; if (bg[n]) continue;
    const np = n * 4;
    const d = Math.abs(data[p]-data[np]) + Math.abs(data[p+1]-data[np+1]) + Math.abs(data[p+2]-data[np+2]);
    if (d <= TOL && data[np] > 150) { bg[n] = 1; q.push(n); }
  }
}
// pass 2: enclosed background pockets (e.g. the hole inside a ring)
let br=0,bgc=0,bb=0,cnt=0;
for (let i=0;i<W*H;i+=7) if (bg[i]) { br+=data[i*4]; bgc+=data[i*4+1]; bb+=data[i*4+2]; cnt++; }
br/=cnt; bgc/=cnt; bb/=cnt;
const near = (i) => Math.abs(data[i*4]-br)+Math.abs(data[i*4+1]-bgc)+Math.abs(data[i*4+2]-bb) < 42;
const seen = new Uint8Array(W*H);
for (let s0=0;s0<W*H;s0++) {
  if (bg[s0]||seen[s0]||!near(s0)) continue;
  const comp=[s0]; seen[s0]=1; let k=0;
  while (k<comp.length) {
    const i=comp[k++]; const x=i%W, y=(i/W)|0;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx=x+dx, ny=y+dy; if (nx<0||ny<0||nx>=W||ny>=H) continue;
      const n=ny*W+nx; if (seen[n]||bg[n]) continue;
      const d=Math.abs(data[i*4]-data[n*4])+Math.abs(data[i*4+1]-data[n*4+1])+Math.abs(data[i*4+2]-data[n*4+2]);
      if (d<=TOL+2 && near(n)) { seen[n]=1; comp.push(n); }
    }
  }
  if (comp.length > W*H*0.012) for (const i of comp) bg[i]=1;
}
// feather: alpha = 0 for bg, soften 2px edge
const a = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) a[i] = bg[i] ? 0 : 1;
for (let pass = 0; pass < 2; pass++) {
  const b = Float32Array.from(a);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    a[i] = (b[i]*4 + b[i-1] + b[i+1] + b[i-W] + b[i+W]) / 8;
  }
}
for (let i = 0; i < W * H; i++) data[i*4+3] = Math.round(Math.min(1, a[i] * 1.15) * 255);
await sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim().png().toFile(output);
console.log('saved', output);
