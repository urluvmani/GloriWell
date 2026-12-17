"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Trash2, Upload, X, Plus, Wand2, Box, ExternalLink } from "lucide-react";
import type { Col } from "@/lib/catalog";
import VideoFramesUploader from "@/components/admin/VideoFramesUploader";

type Variant = { _id?: string; name: string; color: string; image: string; tryOnImage: string; wornImage?: string; price?: number; stock: number };
type P = {
  _id?: string; title: string; slug: string; description: string; collectionSlug: string; price: number; compareAtPrice?: number;
  images: string[]; tryOnImage: string; wornImages: string[]; tryOn: { scale: number; x: number; y: number }; variants: Variant[]; stock: number;
  material: string; tags: string[] | string; featured: boolean; status: string;
  spin?: { frames: string[]; width: number; height: number };
  model3d?: { status: string; url?: string; progress?: number; error?: string };
};

const EMPTY: P = { title: "", slug: "", description: "", collectionSlug: "rings", price: 0, images: [], tryOnImage: "", wornImages: [], tryOn: { scale: 1, x: 0, y: 0 }, variants: [], stock: 10, material: "", tags: "", featured: false, status: "active" };

async function upload(file: File, mode: "photo" | "tryon" | "model") {
  const fd = new FormData(); fd.set("file", file); fd.set("mode", mode);
  const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Upload failed");
  return j.url as string;
}

export function UploadBtn({ label, mode, onDone, multiple }: { label: string; mode: "photo" | "tryon" | "model"; onDone: (urls: string[]) => void; multiple?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <label className={`inline-flex items-center gap-2 px-4 h-10 rounded-full border border-sand text-sm cursor-pointer hover:border-ink ${busy ? "opacity-60 pointer-events-none" : ""}`}>
      {busy ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}{busy ? (mode === "tryon" ? "Removing background…" : "Uploading…") : label}
      <input type="file" hidden multiple={multiple} accept={mode === "model" ? ".glb" : "image/*"} onChange={async (e) => {
        const files = Array.from(e.target.files || []); if (!files.length) return;
        setBusy(true);
        try { onDone(await Promise.all(files.map((f) => upload(f, mode)))); } catch (err) { alert((err as Error).message); }
        setBusy(false); e.target.value = "";
      }} />
    </label>
  );
}

export default function ProductForm({ initial, ai3d, collections }: { initial?: P; ai3d?: boolean; collections: Col[] }) {
  const [p, setP] = useState<P>(initial ? { ...EMPTY, ...initial, wornImages: initial.wornImages || [], tags: Array.isArray(initial.tags) ? initial.tags.join(", ") : initial.tags } : { ...EMPTY, collectionSlug: collections[0]?.slug || "rings" });
  const [busy, setBusy] = useState(false);
  const [m3, setM3] = useState(initial?.model3d);
  const router = useRouter();
  const set = <K extends keyof P>(k: K, v: P[K]) => setP((x) => ({ ...x, [k]: v }));
  const kind = collections.find((c) => c.slug === p.collectionSlug)?.tryOn || "finger";

  // poll the AI 3D job
  useEffect(() => {
    if (!p._id || m3?.status !== "processing") return;
    const t = setInterval(async () => { const r = await fetch(`/api/admin/products/${p._id}/model3d`); if (r.ok) setM3(await r.json()); }, 8000);
    return () => clearInterval(t);
  }, [p._id, m3?.status]);

  const save = async () => {
    if (!p.title || !p.price) return alert("Title and price are required");
    setBusy(true);
    const r = await fetch(p._id ? `/api/admin/products/${p._id}` : "/api/admin/products", { method: p._id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return alert(j.error);
    if (!p._id) router.replace(`/admin/products/${j._id}`);
    else { setP((x) => ({ ...x, slug: j.slug })); setM3(j.model3d); router.refresh(); }
  };
  const del = async () => {
    if (!p._id || !confirm("Delete this product?")) return;
    await fetch(`/api/admin/products/${p._id}`, { method: "DELETE" });
    router.replace("/admin/products"); router.refresh();
  };
  const gen3d = async () => {
    const r = await fetch(`/api/admin/products/${p._id}/model3d`, { method: "POST" });
    setM3(await r.json());
  };
  const variant = (i: number, patch: Partial<Variant>) => set("variants", p.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-6 gap-3">
        <div><Link href="/admin/products" className="text-sm text-muted">← Products</Link><h1 className="font-display text-3xl sm:text-4xl">{p._id ? p.title || "Edit product" : "New product"}</h1></div>
        <div className="flex gap-2">
          {p._id && <Link href={`/products/${p.slug}`} target="_blank" className="btn btn-light !h-11 !px-4"><ExternalLink size={15} /></Link>}
          {p._id && <button onClick={del} className="btn btn-light !h-11 !px-4 !text-red-600 !border-red-200"><Trash2 size={15} /></button>}
          <button onClick={save} disabled={busy} className="btn btn-dark !h-11">{busy && <Loader2 size={15} className="animate-spin" />}Save</button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="space-y-6">
          <section className="card p-5 space-y-4">
            <div><label className="label">Title</label><input className="input" value={p.title} onChange={(e) => set("title", e.target.value)} /></div>
            <div><label className="label">Description</label><textarea rows={5} className="input" value={p.description} onChange={(e) => set("description", e.target.value)} /></div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><label className="label">Collection</label>
                <select className="input" value={p.collectionSlug} onChange={(e) => set("collectionSlug", e.target.value)}>{collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}{c.visible ? "" : " (hidden)"}</option>)}</select>
              </div>
              <div><label className="label">Status</label>
                <select className="input" value={p.status} onChange={(e) => set("status", e.target.value)}><option value="active">Active (visible)</option><option value="draft">Draft (hidden)</option></select>
              </div>
              <div><label className="label">Price (Rs)</label><input type="number" className="input" value={p.price || ""} onChange={(e) => set("price", Number(e.target.value))} /></div>
              <div><label className="label">Compare-at price (Rs, optional)</label><input type="number" className="input" value={p.compareAtPrice || ""} onChange={(e) => set("compareAtPrice", Number(e.target.value) || undefined)} /></div>
              <div><label className="label">Stock</label><input type="number" className="input" value={p.stock} onChange={(e) => set("stock", Number(e.target.value))} /></div>
              <div><label className="label">URL slug</label><input className="input" value={p.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto from title" /></div>
            </div>
            <div><label className="label">Material</label><input className="input" value={p.material} onChange={(e) => set("material", e.target.value)} /></div>
            <div><label className="label">Tags (comma separated)</label><input className="input" value={p.tags as string} onChange={(e) => set("tags", e.target.value)} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.featured} onChange={(e) => set("featured", e.target.checked)} className="w-4 h-4 accent-ink" /> Show on home page (featured)</label>
          </section>

          <section className="card p-5 space-y-4">
            <div className="flex items-center justify-between"><p className="font-semibold">Photos</p><UploadBtn label="Upload photos" mode="photo" multiple onDone={(u) => set("images", [...p.images, ...u])} /></div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {p.images.map((src, i) => (
                <div key={src + i} className="relative aspect-[4/5] rounded-xl overflow-hidden bg-cream-2 group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  <button onClick={() => set("images", p.images.filter((_, j) => j !== i))} className="absolute top-1 right-1 bg-white/90 rounded-full p-1"><X size={12} /></button>
                  {i > 0 && <button onClick={() => set("images", [src, ...p.images.filter((_, j) => j !== i)])} className="absolute bottom-1 left-1 bg-white/90 rounded-full px-2 text-[10px]">Make main</button>}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted">First photo is the main one. Tip: shoot on a plain white/cream background — then the try-on and 3D work best.</p>
          </section>

          <section className="card p-5 space-y-4">
            <div className="flex items-center justify-between"><p className="font-semibold">Colour / variants</p>
              <button onClick={() => set("variants", [...p.variants, { name: "", color: "#c0b4dc", image: "", tryOnImage: "", stock: 10 }])} className="inline-flex items-center gap-1 text-sm"><Plus size={15} /> Add variant</button></div>
            {p.variants.map((v, i) => (
              <div key={v._id || i} className="grid grid-cols-[auto_1fr_90px_auto] gap-3 items-center border border-cream-2 rounded-xl p-3">
                <input type="color" value={v.color} onChange={(e) => variant(i, { color: e.target.value })} className="w-10 h-10 rounded-full overflow-hidden" />
                <input className="input !h-10" placeholder="Name e.g. Lavender" value={v.name} onChange={(e) => variant(i, { name: e.target.value })} />
                <input className="input !h-10" type="number" placeholder="Stock" value={v.stock} onChange={(e) => variant(i, { stock: Number(e.target.value) })} />
                <button onClick={() => set("variants", p.variants.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
                <div className="col-span-4 flex flex-wrap items-center gap-3">
                  {v.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={v.image} alt="" className="w-12 h-14 object-cover rounded-lg" />}
                  <UploadBtn label="Photo" mode="photo" onDone={([u]) => variant(i, { image: u })} />
                  {v.wornImage && /* eslint-disable-next-line @next/next/no-img-element */ <img src={v.wornImage} alt="" className="w-12 h-14 object-cover rounded-lg" />}
                  <UploadBtn label={v.wornImage ? "Replace worn photo" : "Worn photo (try-on)"} mode="photo" onDone={([u]) => variant(i, { wornImage: u })} />
                  {v.wornImage && <button onClick={() => variant(i, { wornImage: "" })} className="text-xs underline">remove</button>}
                  <input className="input !h-10 !w-32" type="number" placeholder="Price (opt.)" value={v.price || ""} onChange={(e) => variant(i, { price: Number(e.target.value) || undefined })} />
                </div>
              </div>
            ))}
            {!p.variants.length && <p className="text-xs text-muted">No variants — the product is sold in one style.</p>}
          </section>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6">
          <section className="card p-5 space-y-4">
            <p className="font-semibold flex items-center gap-2"><Wand2 size={16} className="text-gold" /> Try-on photos</p>
            <p className="text-xs text-muted">Photos of this piece being worn ({kind === "neck" ? "on the neck" : kind === "ears" ? "on the ears" : kind === "wrist" ? "on the wrist" : "on the hand"}). Customers see them when they tap &quot;Try on&quot;. A colour&apos;s own worn photo (in Colour / variants) is shown first for that colour.</p>
            {p.wornImages.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {p.wornImages.map((u, i) => (
                  <div key={u} className="relative group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt="" className="w-full aspect-[4/5] object-cover rounded-lg" />
                    <button onClick={() => set("wornImages", p.wornImages.filter((_, j) => j !== i))} className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 grid place-items-center" aria-label="Remove"><X size={13} /></button>
                    {i > 0 && <button onClick={() => { const l = [...p.wornImages]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; set("wornImages", l); }} className="absolute bottom-1 left-1 text-[10px] px-1.5 rounded bg-white/90">← first</button>}
                  </div>
                ))}
              </div>
            )}
            <UploadBtn label="Upload try-on photos" mode="photo" multiple onDone={(urls) => set("wornImages", [...p.wornImages, ...urls])} />
          </section>

          <section className="card p-5 space-y-3">
            <p className="font-semibold flex items-center gap-2"><Box size={16} className="text-gold" /> 360° video (best)</p>
            <VideoFramesUploader value={p.spin} onChange={(r) => set("spin", r)} set="spin" aspect={4 / 5} defaultCount={60} maxW={1000}
              hint="Upload a 4–6 second video of the piece turning one full circle on a plain background (phone on a stand, piece on a turntable). Customers can then spin it with their finger. Remember to Save." />
          </section>

        </div>
      </div>
    </div>
  );
}
