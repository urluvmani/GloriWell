"use client";
import { useEffect, useRef, useState } from "react";
import { Film, Loader2, Trash2 } from "lucide-react";
import { cropRect, extractFrames, loadVideo, seek, uploadFrames, type Crop } from "@/lib/extract-frames";

type Result = { frames: string[]; width: number; height: number };

/**
 * Admin tool: pick a video, choose the part to use (start/end), zoom/crop onto the jewellery,
 * and turn it into an image sequence (for the 360° viewer or the scroll-played hero).
 */
export default function VideoFramesUploader({
  value, onChange, set, aspect, defaultCount, maxW, hint,
}: { value?: Result; onChange: (r: Result) => void; set: string; aspect: number | null; defaultCount: number; maxW: number; hint: string }) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [name, setName] = useState("");
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [crop, setCrop] = useState<Crop>({ zoom: 1, cx: 0.5, cy: 0.5, aspect });
  const [count, setCount] = useState(defaultCount);
  const [previewT, setPreviewT] = useState(0);
  const [stage, setStage] = useState<"" | "extract" | "upload">("");
  const [progress, setProgress] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);

  const pick = async (f?: File) => {
    if (!f) return;
    try {
      const v = await loadVideo(URL.createObjectURL(f));
      setVideo(v); setName(f.name); setStart(0); setEnd(v.duration); setPreviewT(0);
      setCrop({ zoom: 1, cx: 0.5, cy: 0.5, aspect });
    } catch (e) { alert((e as Error).message); }
  };

  // live preview of the crop at the chosen time
  useEffect(() => {
    if (!video || !canvas.current) return;
    let cancel = false;
    (async () => {
      await seek(video, previewT);
      if (cancel || !canvas.current) return;
      const r = cropRect(video.videoWidth, video.videoHeight, crop);
      const c = canvas.current, ctx = c.getContext("2d")!;
      c.width = 360; c.height = Math.round((360 * r.h) / r.w);
      ctx.drawImage(video, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
    })();
    return () => { cancel = true; };
  }, [video, previewT, crop]);

  const run = async () => {
    if (!video) return;
    try {
      setStage("extract"); setProgress(0);
      const { blobs, width, height } = await extractFrames(video, { count, start, end, maxW, crop, onProgress: setProgress });
      setStage("upload"); setProgress(0);
      const frames = await uploadFrames(blobs, set, setProgress);
      onChange({ frames, width, height });
      setVideo(null); setName("");
    } catch (e) { alert((e as Error).message); }
    setStage("");
  };

  const busy = stage !== "";
  const dur = video?.duration || 0;
  const Slider = ({ label, v, min, max, step, on }: { label: string; v: number; min: number; max: number; step: number; on: (n: number) => void }) => (
    <div><label className="label flex justify-between"><span>{label}</span><span className="normal-case tracking-normal">{v.toFixed(step < 1 ? 2 : 0)}</span></label>
      <input type="range" className="w-full accent-ink" min={min} max={max} step={step} value={v} onChange={(e) => on(Number(e.target.value))} disabled={busy} /></div>
  );

  return (
    <div className="space-y-3">
      {value?.frames?.length ? (
        <div className="flex items-center gap-3 text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value.frames[0]} alt="" className="w-14 h-16 object-cover rounded-lg bg-cream-2" />
          <span className="flex-1 text-green-700">✓ {value.frames.length} frames live</span>
          <button type="button" onClick={() => onChange({ frames: [], width: 0, height: 0 })} className="text-red-600" aria-label="Remove"><Trash2 size={15} /></button>
        </div>
      ) : <p className="text-xs text-muted">{hint}</p>}

      <label className={`inline-flex items-center gap-2 px-4 h-10 rounded-full border border-sand text-sm cursor-pointer hover:border-ink ${busy ? "opacity-50 pointer-events-none" : ""}`}>
        <Film size={15} />{value?.frames?.length ? "Replace video" : "Choose video"}
        <input type="file" accept="video/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </label>

      {video && (
        <div className="border border-cream-2 rounded-xl p-3 space-y-3">
          <p className="text-xs text-muted truncate">{name} · {dur.toFixed(1)}s · {video.videoWidth}×{video.videoHeight}</p>
          {video.videoWidth < 700 && <p className="text-xs text-amber-700">Low resolution video — frames will look soft. Send the original file, not via WhatsApp.</p>}
          <canvas ref={canvas} className="w-full rounded-lg bg-cream-2" />
          {Slider({ label: "Preview time (s)", v: previewT, min: 0, max: dur, step: 0.01, on: setPreviewT })}
          <div className="grid grid-cols-2 gap-3">
            {Slider({ label: "Start (s)", v: start, min: 0, max: dur, step: 0.01, on: (n) => { setStart(Math.min(n, end - 0.2)); setPreviewT(n); } })}
            {Slider({ label: "End (s)", v: end, min: 0, max: dur, step: 0.01, on: (n) => { setEnd(Math.max(n, start + 0.2)); setPreviewT(n); } })}
          </div>
          {Slider({ label: "Zoom", v: crop.zoom, min: 1, max: 4, step: 0.01, on: (n) => setCrop({ ...crop, zoom: n }) })}
          <div className="grid grid-cols-2 gap-3">
            {Slider({ label: "Left / right", v: crop.cx, min: 0, max: 1, step: 0.01, on: (n) => setCrop({ ...crop, cx: n }) })}
            {Slider({ label: "Up / down", v: crop.cy, min: 0, max: 1, step: 0.01, on: (n) => setCrop({ ...crop, cy: n }) })}
          </div>
          <div><label className="label">Number of frames</label>
            <select className="input !h-10" value={count} onChange={(e) => setCount(Number(e.target.value))} disabled={busy}>
              {[24, 36, 48, 60, 72, 96, 120].map((n) => <option key={n} value={n}>{n} frames{n === defaultCount ? " (recommended)" : ""}</option>)}
            </select></div>
          <p className="text-xs text-muted">For 360°: set Start/End so exactly one full turn is used. Zoom in until the piece fills the frame.</p>
          <button type="button" onClick={run} disabled={busy} className="btn btn-dark w-full !h-11">
            {busy && <Loader2 size={15} className="animate-spin" />}
            {stage === "extract" ? `Reading frames ${progress}/${count}` : stage === "upload" ? `Uploading ${progress}/${count}` : "Create frames"}
          </button>
        </div>
      )}
    </div>
  );
}
