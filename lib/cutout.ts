import sharp from "sharp";

/**
 * Removes a plain light background from a product photo (flood fill from the edges + enclosed pockets
 * such as the hole of a ring). Returns a trimmed transparent PNG. Works best on white/cream studio shots.
 */
export async function removeBackground(input: Buffer, tol = 7): Promise<Buffer> {
  const { data, info } = await sharp(input).rotate().resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const bg = new Uint8Array(W * H);
  const q: number[] = [];
  const push = (x: number, y: number) => { const i = y * W + x; if (!bg[i]) { bg[i] = 1; q.push(i); } };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
  for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const diff = (a: number, b: number) => Math.abs(data[a * 4] - data[b * 4]) + Math.abs(data[a * 4 + 1] - data[b * 4 + 1]) + Math.abs(data[a * 4 + 2] - data[b * 4 + 2]);
  while (q.length) {
    const i = q.pop()!; const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of D) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = ny * W + nx;
      if (bg[n]) continue;
      if (diff(i, n) <= tol && data[n * 4] > 150) { bg[n] = 1; q.push(n); }
    }
  }
  let br = 0, bgc = 0, bb = 0, cnt = 0;
  for (let i = 0; i < W * H; i += 7) if (bg[i]) { br += data[i * 4]; bgc += data[i * 4 + 1]; bb += data[i * 4 + 2]; cnt++; }
  if (cnt) { br /= cnt; bgc /= cnt; bb /= cnt; }
  const near = (i: number) => Math.abs(data[i * 4] - br) + Math.abs(data[i * 4 + 1] - bgc) + Math.abs(data[i * 4 + 2] - bb) < 42;
  const seen = new Uint8Array(W * H);
  for (let s0 = 0; s0 < W * H; s0++) {
    if (bg[s0] || seen[s0] || !near(s0)) continue;
    const comp = [s0]; seen[s0] = 1; let k = 0;
    while (k < comp.length) {
      const i = comp[k++]; const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of D) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (seen[n] || bg[n]) continue;
        if (diff(i, n) <= tol + 2 && near(n)) { seen[n] = 1; comp.push(n); }
      }
    }
    if (comp.length > W * H * 0.012) for (const i of comp) bg[i] = 1;
  }
  const a = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) a[i] = bg[i] ? 0 : 1;
  for (let pass = 0; pass < 2; pass++) {
    const b = Float32Array.from(a);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      a[i] = (b[i] * 4 + b[i - 1] + b[i + 1] + b[i - W] + b[i + W]) / 8;
    }
  }
  for (let i = 0; i < W * H; i++) data[i * 4 + 3] = Math.round(Math.min(1, a[i] * 1.15) * 255);
  return sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim().png({ compressionLevel: 9 }).toBuffer();
}
