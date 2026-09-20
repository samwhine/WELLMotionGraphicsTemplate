"use client";
/* eslint-disable @next/next/no-img-element -- local object URL preview is intentionally not optimized or uploaded. */

import { ChangeEvent, CSSProperties, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Layers3, Play, Pause, RotateCcw, Save, Sparkles, SlidersHorizontal, Upload, WandSparkles } from "lucide-react";
import { GlassButton } from "@/components/glass/GlassButton";

type PresetId = "glass-notification" | "imessage" | "social-card" | "glass-counter" | "browser-search" | "location-pill";
type Preset = { id: PresetId; name: string; group: string; description: string; icon: string; accent: string };
type Layer = { id: string; name: string; type: string; visible: boolean; color: string };

const PRESETS: Preset[] = [
  { id: "glass-notification", name: "Liquid Glass Notification", group: "iOS / Glass", description: "Multi-stage iOS alert with material refraction, icon bloom, text reveal, and spring exit.", icon: "spark", accent: "#9cc4ff" },
  { id: "imessage", name: "iMessage Pop", group: "Chat / Messaging", description: "Message bubble with character-ready pop, send pulse, and clean reverse exit.", icon: "message", accent: "#62e889" },
  { id: "social-card", name: "Social Profile Card", group: "Social / UI", description: "Avatar, handle, stats, gradient ring, and follow interaction with staggered layers.", icon: "profile", accent: "#ff8bc5" },
  { id: "glass-counter", name: "Frosted Glass Counter", group: "Data / UI", description: "Animated metric card with rolling value, bloom, and responsive micro-interaction.", icon: "counter", accent: "#f4c46d" },
  { id: "browser-search", name: "Browser Search", group: "UI / Mockups", description: "Safari-style field with caret, typing reveal, result card, and reverse transition.", icon: "search", accent: "#b7b9ff" },
  { id: "location-pill", name: "iOS Location Pill", group: "iOS / Widgets", description: "Rounded location chip with map glyph, pulse ring, and soft material exit.", icon: "pin", accent: "#8ce5dc" },
];

const INITIAL_LAYERS: Layer[] = [
  { id: "bloom", name: "Atmosphere / Bloom", type: "Background", visible: true, color: "#9cc4ff" },
  { id: "surface", name: "Liquid glass surface", type: "Material", visible: true, color: "#ffffff" },
  { id: "icon", name: "App icon / glyph", type: "Shape", visible: true, color: "#9cc4ff" },
  { id: "title", name: "Title + timestamp", type: "Text", visible: true, color: "#ffffff" },
  { id: "body", name: "Message copy", type: "Text", visible: true, color: "#d8e2ff" },
  { id: "action", name: "Action pill", type: "Control", visible: true, color: "#9cc4ff" },
  { id: "exit", name: "Exit motion / blur", type: "Effect", visible: true, color: "#9cc4ff" },
];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const outCubic = (n: number) => 1 - Math.pow(1 - n, 3);
const inCubic = (n: number) => n * n * n;
const inOut = (time: number, start: number, end: number) => smooth(clamp((time - start) / Math.max(0.001, end - start), 0, 1));

function Glyph({ kind, accent }: { kind: string; accent: string }) {
  if (kind === "message") return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 6.5h14v9H9l-4 3v-12Z" /><path d="M8 10h8M8 13h5" /></svg>;
  if (kind === "profile") return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="3" /><path d="M5.5 19c.7-3 2.9-4.5 6.5-4.5s5.8 1.5 6.5 4.5" /></svg>;
  if (kind === "counter") return <span className="text-lg font-semibold">↗</span>;
  if (kind === "search") return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.8" cy="10.8" r="5.8" /><path d="m15.3 15.3 4.2 4.2" /></svg>;
  if (kind === "pin") return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 10.5c0 4.2-6 9-6 9s-6-4.8-6-9a6 6 0 1 1 12 0Z" /><circle cx="12" cy="10.5" r="2" /></svg>;
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={accent} strokeWidth="1.8"><path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2 2-5.5Z" /></svg>;
}

function NotificationCanvas({ preset, progress, duration, blur, layers }: { preset: Preset; progress: number; duration: number; blur: number; layers: Layer[] }) {
  const visible = (id: string) => layers.find((layer) => layer.id === id)?.visible !== false;
  const exitT = duration - progress;
  const entry = outCubic(inOut(progress, 0.05, 0.72));
  const exit = outCubic(clamp(exitT / 0.72, 0, 1));
  const surfaceStyle: CSSProperties = { opacity: Math.min(entry, exit), transform: `translate3d(0, ${18 * (1 - entry) + 12 * (1 - exit)}px, 0) scale(${0.94 + entry * 0.06 - (1 - exit) * 0.025})`, filter: `blur(${(1 - Math.min(entry, exit)) * 12}px)`, transition: "transform 70ms linear, opacity 70ms linear, filter 70ms linear" };
  const iconEntry = outCubic(inOut(progress, 0.18, 0.68));
  const copyEntry = outCubic(inOut(progress, 0.28, 0.88));
  const actionEntry = outCubic(inOut(progress, 0.56, 1.08));
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0f1b]" style={{ background: `radial-gradient(circle at ${32 + progress * 2}% ${24 + progress * 2}%, ${preset.accent}36, transparent 34%), radial-gradient(circle at 86% 78%, #bd8dff22, transparent 38%), linear-gradient(145deg,#161e31,#080a11 72%)` }}>
      <div className="absolute inset-0 opacity-[.18]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)", backgroundSize: "32px 32px", transform: `translate(${progress * -2}px, ${progress * -1}px)` }} />
      <div className="absolute inset-x-5 top-7 flex items-center justify-between text-[10px] text-white/50"><span>9:41</span><span>▴　▪︎　▪︎</span></div>
      {visible("bloom") && <div className="absolute -left-20 top-16 h-60 w-60 rounded-full blur-[80px]" style={{ background: preset.accent, opacity: 0.12 + Math.sin(progress * 1.8) * 0.04 }} />}
      {visible("surface") && <div className="absolute inset-x-5 top-[24%]" style={{ ...surfaceStyle, filter: `blur(${(1 - Math.min(entry, exit)) * 12}px) drop-shadow(0 22px ${blur}px ${preset.accent}45)` }}>
        <div className="relative overflow-hidden rounded-[25px] border border-white/20 bg-white/[.115] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.2)] backdrop-blur-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-white/[.18] via-transparent to-white/[.03]" />
          {visible("icon") && <div className="relative flex items-start gap-3" style={{ transform: `translate3d(${(1 - iconEntry) * -12}px, ${(1 - iconEntry) * 9}px, 0) scale(${0.82 + iconEntry * 0.18})`, opacity: iconEntry }}>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] border border-white/25 text-white shadow-lg" style={{ background: `linear-gradient(145deg,${preset.accent},${preset.accent}99)`, boxShadow: `0 8px 24px ${preset.accent}44` }}><Glyph kind={preset.icon} accent={preset.accent} /></div>
            <div className="min-w-0 flex-1">
              {visible("title") && <div className="flex items-center justify-between gap-2" style={{ transform: `translateY(${(1 - copyEntry) * 8}px)`, opacity: copyEntry }}><span className="text-[12px] font-semibold tracking-[-.01em] text-white">{preset.name}</span><span className="text-[10px] text-white/45">now</span></div>}
              {visible("body") && <p className="mt-1.5 text-[11px] leading-[1.55] text-white/65" style={{ transform: `translateY(${(1 - copyEntry) * 10}px)`, opacity: copyEntry }}>Your composition is ready. Smooth, editable, and built for your timeline.</p>}
              {visible("action") && <div className="mt-3 flex items-center gap-2" style={{ transform: `translateY(${(1 - actionEntry) * 10}px) scale(${0.96 + actionEntry * 0.04})`, opacity: actionEntry }}><span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9px] font-medium text-white/75">Preview</span><span className="text-[9px] text-white/35">5.0 seconds</span></div>}
            </div>
          </div>}
        </div>
      </div>}
      {visible("exit") && <div className="absolute bottom-8 left-5 right-5 flex items-center justify-between text-[9px] uppercase tracking-[.18em] text-white/30" style={{ opacity: exit, transform: `translateY(${(1 - exit) * 8}px)` }}><span>WELL / {preset.group}</span><span>{progress.toFixed(2)}s</span></div>}
    </div>
  );
}

export default function StudioPage() {
  const [preset, setPreset] = useState<Preset>(PRESETS[0]!);
  const [duration, setDuration] = useState(5.4);
  const [fps, setFps] = useState(60);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [easing, setEasing] = useState("Cubic in / out");
  const [blur, setBlur] = useState(18);
  const [scale, setScale] = useState(1);
  const [layers, setLayers] = useState(INITIAL_LAYERS);
  const [assetUrl, setAssetUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (!playing) return; const timer = window.setInterval(() => setProgress((value) => value >= duration ? 0 : value + 1 / fps), 1000 / fps); return () => window.clearInterval(timer); }, [playing, duration, fps]);
  const displayTime = useMemo(() => `${progress.toFixed(2)}s / ${duration.toFixed(1)}s`, [progress, duration]);
  const handleAsset = (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (file) setAssetUrl(URL.createObjectURL(file)); };
  const saveDraft = () => { window.localStorage.setItem("well-motion-studio-project", JSON.stringify({ preset: preset.id, duration, fps, easing, blur, scale, layers })); setSaved(true); window.setTimeout(() => setSaved(false), 1800); };
  const downloadProject = () => { const blob = new Blob([JSON.stringify({ app: "WELL Motion Graphics Template", author: "Samuel Extehines Heydemans", github: "samwhine", preset, duration, fps, easing, blur, scale, layers }, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `well-motion-${preset.id}.json`; anchor.click(); URL.revokeObjectURL(url); };
  return <div className="-mx-4 -mt-6 flex min-h-[calc(100vh-64px)] flex-col bg-[#08090c] text-ink sm:-mx-6 lg:-mx-10"><header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0c0e13]/90 px-4 py-3 backdrop-blur-2xl sm:px-6"><div className="flex items-center gap-3"><Link href="/motion" className="text-sm text-ink-faint hover:text-ink">← Library</Link><div className="h-4 w-px bg-white/10" /><div className="flex items-center gap-2 text-sm font-medium"><Sparkles className="h-4 w-4 text-blue-300" />WELL Motion Studio <span className="rounded-full bg-blue-400/10 px-2 py-0.5 text-[10px] text-blue-200">COMPONENT MOTION</span></div></div><div className="flex items-center gap-2"><span className="hidden text-xs text-ink-faint sm:inline">Local composition · no upload</span><GlassButton variant="ghost" size="sm" onClick={saveDraft}><Save className="h-3.5 w-3.5" />{saved ? "Saved" : "Save draft"}</GlassButton><GlassButton variant="primary" size="sm" onClick={downloadProject}><Download className="h-3.5 w-3.5" />Export project</GlassButton></div></header><div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_290px]"><aside className="border-b border-white/[0.08] bg-[#0d0f14] p-4 lg:border-b-0 lg:border-r"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-medium uppercase tracking-[0.16em] text-ink-faint">Presets</span><span className="text-[10px] text-ink-faint">{PRESETS.length} compositions</span></div><div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">{PRESETS.map((item) => <button key={item.id} onClick={() => setPreset(item)} className={`motion-smooth min-w-[180px] rounded-xl border p-3 text-left lg:min-w-0 ${preset.id === item.id ? "border-blue-300/50 bg-blue-300/10" : "border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.06]"}`}><div className="mb-2 flex items-center justify-between"><span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `${item.accent}22`, color: item.accent }}><Glyph kind={item.icon} accent={item.accent} /></span><span className="text-[10px] text-ink-faint">{item.group}</span></div><div className="text-sm font-medium text-ink">{item.name}</div><div className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-faint">{item.description}</div></button>)}</div><label className="mt-5 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/15 px-3 py-3 text-xs text-ink-muted hover:bg-white/[0.04]"><Upload className="h-4 w-4" />Replace local asset<input type="file" accept="image/*" onChange={handleAsset} className="hidden" /></label>{assetUrl && <div className="mt-3 overflow-hidden rounded-lg border border-white/10"><img src={assetUrl} alt="Uploaded local asset" className="h-20 w-full object-cover" /><div className="px-2 py-1 text-[10px] text-ink-faint">Local object URL · never uploaded</div></div>}</aside><main className="flex min-w-0 flex-col bg-[radial-gradient(circle_at_50%_30%,rgba(92,126,255,.12),transparent_45%)]"><div className="flex flex-1 items-center justify-center p-5 sm:p-10"><div className="relative aspect-[9/16] w-full max-w-[340px] overflow-hidden rounded-[30px] border border-white/15 bg-[#121521] shadow-[0_35px_100px_rgba(0,0,0,.55)]" style={{ transform: `scale(${scale})`, transition: "transform 520ms var(--ease-cubic-in-out)" }}><NotificationCanvas preset={preset} progress={progress} duration={duration} blur={blur} layers={layers} /></div></div><div className="border-t border-white/[0.08] bg-[#0d0f14] p-4"><div className="mb-3 flex items-center gap-3"><GlassButton variant="glass" size="icon" onClick={() => setPlaying((value) => !value)} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</GlassButton><GlassButton variant="ghost" size="icon" onClick={() => { setProgress(0); setPlaying(false); }} aria-label="Reset"><RotateCcw className="h-4 w-4" /></GlassButton><span className="font-mono text-xs text-ink-faint">{displayTime}</span><span className="ml-auto text-xs text-ink-faint">{fps} fps · 1080 × 1920</span></div><input type="range" min="0" max={duration} step="0.01" value={progress} onChange={(event) => setProgress(Number(event.target.value))} className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-blue-300" /><div className="mt-3 grid grid-cols-5 gap-1">{[0, 1, 2, 3, 4].map((mark) => <div key={mark} className="h-1 rounded-full bg-white/10" style={{ opacity: progress / duration * 4 >= mark ? 1 : .4 }} />)}</div></div></main><aside className="border-t border-white/[0.08] bg-[#0d0f14] p-4 lg:border-l lg:border-t-0"><div className="mb-5 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-ink-faint"><SlidersHorizontal className="h-4 w-4" />Inspector</div><section className="space-y-4"><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Composition duration</span><span className="font-mono text-ink">{duration.toFixed(1)}s</span></label><input type="range" min="5" max="120" step="0.1" value={duration} onChange={(event) => { const value = Number(event.target.value); setDuration(value); setProgress((current) => clamp(current, 0, value)); }} className="w-full accent-blue-300" /></div><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Frame rate</span></label><select value={fps} onChange={(event) => setFps(Number(event.target.value))} className="w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-ink"><option value={24}>24 fps</option><option value={30}>30 fps</option><option value={60}>60 fps</option></select></div><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Keyframe easing</span></label><select value={easing} onChange={(event) => setEasing(event.target.value)} className="w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-ink"><option>Cubic in / out</option><option>Spring / overshoot</option><option>Expo out</option><option>Back in / out</option></select></div><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Motion blur</span><span className="font-mono text-ink">{blur}px</span></label><input type="range" min="0" max="40" step="1" value={blur} onChange={(event) => setBlur(Number(event.target.value))} className="w-full accent-blue-300" /></div><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Preview scale</span><span className="font-mono text-ink">{Math.round(scale * 100)}%</span></label><input type="range" min="0.85" max="1.08" step="0.01" value={scale} onChange={(event) => setScale(Number(event.target.value))} className="w-full accent-blue-300" /></div></section><div className="my-6 h-px bg-white/[0.08]" /><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-ink-faint"><Layers3 className="h-4 w-4" />Component layers</div><span className="text-[10px] text-ink-faint">in / hold / out</span></div><div className="space-y-1">{layers.map((layer) => <button key={layer.id} onClick={() => setLayers((items) => items.map((item) => item.id === layer.id ? { ...item, visible: !item.visible } : item))} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-ink-muted hover:bg-white/[0.05]"><span className={`h-2 w-2 rounded-full ${layer.visible ? "bg-blue-300" : "bg-white/15"}`} /><span className="flex-1">{layer.name}</span><span className="text-[10px] text-ink-faint">{layer.type}</span></button>)}</div><div className="mt-6 rounded-xl border border-blue-300/15 bg-blue-300/[0.05] p-3 text-xs leading-relaxed text-ink-faint"><WandSparkles className="mb-2 h-4 w-4 text-blue-200" /><b className="text-ink-muted">Component-level motion</b><br />Every layer enters, settles, holds, and exits with its own cubic/spring timing. Short animations stay short inside a 5s+ composition.</div></aside></div></div>;
}
