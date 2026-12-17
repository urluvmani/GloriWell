"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Pencil, Plus, Trash2, X, ExternalLink } from "lucide-react";
import { UploadBtn } from "@/components/admin/ProductForm";
import CatalogTabs from "@/components/admin/CatalogTabs";
import { TRYON_LABEL, type Col, type TryOnKind } from "@/lib/catalog";

type Row = Col & { products: number };
type Draft = { _id?: string; name: string; slug: string; tagline: string; image: string; tryOn: TryOnKind; visible: boolean };
const BLANK: Draft = { name: "", slug: "", tagline: "", image: "", tryOn: "finger", visible: true };

export default function CollectionsAdmin() {
  const [list, setList] = useState<Row[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [del, setDel] = useState<Row | null>(null);
  const [moveTo, setMoveTo] = useState("");

  const load = () => fetch("/api/admin/collections").then((r) => r.json()).then(setList);
  useEffect(() => { load(); }, []);

  const api = async (url: string, method: string, body?: unknown) => {
    setBusy(true); setErr("");
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error || "Something went wrong"); return false; }
    await load(); return true;
  };

  const save = async () => {
    if (!draft) return;
    const ok = draft._id ? await api(`/api/admin/collections/${draft._id}`, "PATCH", draft) : await api("/api/admin/collections", "POST", draft);
    if (ok) setDraft(null);
  };
  const move = async (i: number, d: -1 | 1) => {
    if (!list) return;
    const l = [...list]; const j = i + d; if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]]; setList(l);
    await api("/api/admin/collections", "PUT", { ids: l.map((x) => x._id) });
  };
  const remove = async () => {
    if (!del) return;
    const q = del.products ? `?moveTo=${encodeURIComponent(moveTo)}` : "";
    if (await api(`/api/admin/collections/${del._id}${q}`, "DELETE")) setDel(null);
  };

  if (!list) return <Loader2 className="animate-spin" />;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <div className="max-w-3xl">
      <CatalogTabs active="collections" />
      <div className="flex items-center justify-between mb-2">
        <h1 className="font-display text-4xl">Collections</h1>
        <button onClick={() => { setErr(""); setDraft({ ...BLANK }); }} className="btn btn-dark !h-11"><Plus size={16} /> Add collection</button>
      </div>
      <p className="text-sm text-muted mb-6">These show in the store menu, footer and home page, in this order. Hidden collections disappear from the store but keep their products.</p>
      {err && !draft && !del && <p className="mb-4 text-sm text-red-600">{err}</p>}

      <div className="card divide-y divide-cream-2">
        {list.map((c, i) => (
          <div key={c._id} className={`flex items-center gap-3 p-3 sm:p-4 ${c.visible ? "" : "opacity-60"}`}>
            <div className="flex flex-col">
              <button aria-label="Move up" disabled={i === 0 || busy} onClick={() => move(i, -1)} className="p-1 disabled:opacity-20"><ArrowUp size={15} /></button>
              <button aria-label="Move down" disabled={i === list.length - 1 || busy} onClick={() => move(i, 1)} className="p-1 disabled:opacity-20"><ArrowDown size={15} /></button>
            </div>
            <div className="w-14 h-14 rounded-xl overflow-hidden bg-cream-2 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.image && <img src={c.image} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{c.name} {!c.visible && <span className="text-[10px] uppercase tracking-wider bg-cream-2 rounded-full px-2 py-0.5 ml-1">Hidden</span>}</p>
              <p className="text-xs text-muted truncate">/collections/{c.slug} · {c.products} products · worn on {TRYON_LABEL[c.tryOn].toLowerCase()}</p>
            </div>
            <Link href={`/collections/${c.slug}`} target="_blank" aria-label="View" className="p-2 hidden sm:block"><ExternalLink size={16} /></Link>
            <button aria-label={c.visible ? "Hide" : "Show"} title={c.visible ? "Hide from store" : "Show in store"} disabled={busy} onClick={() => api(`/api/admin/collections/${c._id}`, "PATCH", { visible: !c.visible })} className="p-2">{c.visible ? <Eye size={17} /> : <EyeOff size={17} />}</button>
            <button aria-label="Edit" onClick={() => { setErr(""); setDraft({ _id: c._id, name: c.name, slug: c.slug, tagline: c.tagline, image: c.image, tryOn: c.tryOn, visible: c.visible }); }} className="p-2"><Pencil size={16} /></button>
            <button aria-label="Delete" onClick={() => { setErr(""); setMoveTo(list.find((x) => x._id !== c._id)?.slug || ""); setDel(c); }} className="p-2 text-red-600"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>

      {draft && (
        <Modal title={draft._id ? "Edit collection" : "New collection"} onClose={() => setDraft(null)}>
          <div><label className="label">Name</label><input className="input" value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Anklets" autoFocus /></div>
          <div><label className="label">Short line under the name</label><input className="input" value={draft.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="e.g. A little sparkle with every step" /></div>
          <div>
            <label className="label">Link</label>
            <div className="flex items-center gap-1 text-sm"><span className="text-muted">/collections/</span><input className="input flex-1" value={draft.slug} onChange={(e) => set("slug", e.target.value)} placeholder="made from the name if empty" /></div>
            {draft._id && <p className="text-xs text-muted mt-1">Changing the link moves its products with it; old shared links will stop working.</p>}
          </div>
          <div><label className="label">Worn on</label>
            <select className="input" value={draft.tryOn} onChange={(e) => set("tryOn", e.target.value as TryOnKind)}>{(Object.keys(TRYON_LABEL) as TryOnKind[]).map((k) => <option key={k} value={k}>{TRYON_LABEL[k]}</option>)}</select></div>
          <div>
            <label className="label">Cover photo (home page)</label>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {draft.image && <img src={draft.image} alt="" className="w-16 h-20 object-cover rounded-lg" />}
              <UploadBtn label={draft.image ? "Replace" : "Upload cover"} mode="photo" onDone={([u]) => set("image", u)} />
              {draft.image && <button onClick={() => set("image", "")} className="text-xs underline">remove</button>}
            </div>
            <p className="text-xs text-muted mt-1">Without a cover, the first product&apos;s photo is used.</p>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.visible} onChange={(e) => set("visible", e.target.checked)} /> Show in store</label>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button onClick={save} disabled={busy || !draft.name.trim()} className="btn btn-dark w-full !h-11">{busy && <Loader2 size={15} className="animate-spin" />}{draft._id ? "Save" : "Create collection"}</button>
        </Modal>
      )}

      {del && (
        <Modal title={`Delete "${del.name}"?`} onClose={() => setDel(null)}>
          {del.products > 0 ? (
            <>
              <p className="text-sm">It has <b>{del.products} products</b>. Move them to:</p>
              <select className="input" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>{list.filter((x) => x._id !== del._id).map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select>
            </>
          ) : <p className="text-sm">It has no products. This can&apos;t be undone.</p>}
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex gap-2">
            <button onClick={() => setDel(null)} className="btn btn-ghost flex-1 !h-11">Cancel</button>
            <button onClick={remove} disabled={busy} className="btn flex-1 !h-11 bg-red-600 text-white">{busy && <Loader2 size={15} className="animate-spin" />}Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 max-h-[90svh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><p className="font-display text-2xl">{title}</p><button onClick={onClose} aria-label="Close"><X /></button></div>
        {children}
      </div>
    </div>
  );
}
