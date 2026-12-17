import sharp from "sharp";
import { readdirSync, readFileSync } from "fs";
const dir = "scripts/demo-svg";
const bg = (w, h, tint) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="g" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#fbf7f1"/><stop offset=".6" stop-color="${tint}"/><stop offset="1" stop-color="#ddd1c1"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><ellipse cx="${w/2}" cy="${h*0.82}" rx="${w*0.32}" ry="${h*0.03}" fill="#8a6f55" opacity=".12"/></svg>`);
for (const f of readdirSync(dir).filter((f) => f.endsWith(".svg"))) {
  const name = f.replace(".svg", "");
  const svg = readFileSync(`${dir}/${f}`);
  const tryon = await sharp(svg, { density: 300 }).resize({ width: 900, height: 900, fit: "inside" }).png().toBuffer();
  await sharp(tryon).toFile(`public/demo/${name}-tryon.png`);
  const piece = await sharp(svg, { density: 300 }).resize({ width: 620, height: 700, fit: "inside" }).png().toBuffer();
  const tints = ["#efe6da", "#ece4ef", "#efe7dc"];
  for (let i = 0; i < 2; i++) {
    const base = sharp(bg(1000, 1250, tints[i]));
    const p = i === 0 ? piece : await sharp(piece).rotate(-14, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).resize({ width: 560, height: 640, fit: "inside" }).png().toBuffer();
    await base.composite([{ input: p, gravity: "center" }]).webp({ quality: 88 }).toFile(`public/demo/${name}-${i + 1}.webp`);
  }
}
// ring product photos from the real photo
for (const r of ["purple", "black", "champagne"]) {
  await sharp(`public/hero/ring-${r}.jpg`).resize(1000, 1250, { fit: "cover" }).webp({ quality: 90 }).toFile(`public/demo/ring-${r}.webp`);
}
await sharp("public/hero/rings-original.jpg").resize(1000, 1250, { fit: "cover" }).webp({ quality: 88 }).toFile("public/demo/rings-trio.webp");
console.log("done");
