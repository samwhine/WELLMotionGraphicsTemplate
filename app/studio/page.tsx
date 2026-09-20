"use client";
/* eslint-disable @next/next/no-img-element -- local object URL preview is intentionally not optimized or uploaded. */

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, ImagePlus, Layers3, Play, Pause, RotateCcw, Save, Sparkles, SlidersHorizontal, Smartphone, Type, Upload, WandSparkles } from "lucide-react";
import { LiquidGlass } from "@/components/glass/LiquidGlass";
import { GlassButton } from "@/components/glass/GlassButton";

type PresetId = "glass-notification" | "imessage" | "social-card" | "glass-counter" | "browser-search" | "location-pill";
type Preset = { id: PresetId; name: string; group: string; description: string; icon: string; accent: string };
type Layer = { id: string; name: string; type: string; visible: boolean; color: string };

const PRESETS: Preset[] = [
  { id: "glass-notification", name: "Liquid Glass Notification", group: "iOS / Glass", description: "Spring drop-in alert with frosted material, icon, app name, and message.", icon: "✦", accent: "#9cc4ff" },
  { id: "imessage", name: "iMessage Pop", group: "Chat / Messaging", description: "Message bubble with pop-in, send pulse, and soft glass shadow.", icon: "•••", accent: "#62e889" },
  { id: "social-card", name: "Social Profile Card", group: "Social / UI", description: "Avatar, handle, stats, gradient ring, and follow interaction.", icon: "◎", accent: "#ff8bc5" },
  { id: "glass-counter", name: "Frosted Glass Counter", group: "Data / UI", description: "Animated metric card with rolling value and subtle bloom.", icon: "↗", accent: "#f4c46d" },
  { id: "browser-search", name: "Browser Search", group: "UI / Mockups", description: "Safari-style search field with caret, typing, and result reveal.", icon: "⌕", accent: "#b7b9ff" },
  { id: "location-pill", name: "iOS Location Pill", group: "iOS / Widgets", description: "Rounded location chip with live pulse and map-pin glyph.", icon: "⌖", accent: "#8ce5dc" },
];

const INITIAL_LAYERS: Layer[] = [
  { id: "bg", name: "Background / Liquid", type: "Shape", visible: true, color: "#161a2b" },
  { id: "glass", name: "Glass surface", type: "Shape", visible: true, color: "#ffffff" },
  { id: "icon", name: "App icon", type: "Asset", visible: true, color: "#9cc4ff" },
  { id: "title", name: "Title + copy", type: "Text", visible: true, color: "#ffffff" },
  { id: "shadow", name: "Motion blur / shadow", type: "Effect", visible: true, color: "#9cc4ff" },
];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export default function StudioPage() {
  const [preset, setPreset] = useState<Preset>(PRESETS[0]!);
  const [duration, setDuration] = useState(5.4);
  const [fps, setFps] = useState(60);
  const [progress, setProgress] = useState(2.2);
  const [playing, setPlaying] = useState(false);
  const [easing, setEasing] = useState("Cubic in / out");
  const [blur, setBlur] = useState(18);
  const [scale, setScale] = useState(1);
  const [layers, setLayers] = useState(INITIAL_LAYERS);
  const [assetUrl, setAssetUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const savedProject = window.localStorage.getItem("well-motion-studio-project");
    if (!savedProject) return;
    try {
      const data = JSON.parse(savedProject) as { duration?: number; fps?: number; blur?: number; scale?: number };
      if (data.duration) setDuration(data.duration);
      if (data.fps) setFps(data.fps);
      if (data.blur) setBlur(data.blur);
      if (data.scale) setScale(data.scale);
    } catch { /* ignore corrupt local draft */ }
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setProgress((value) => value >= duration ? 0 : value + 0.04), 40);
    return () => window.clearInterval(timer);
  }, [playing, duration]);

  const displayTime = useMemo(() => `${progress.toFixed(2)}s / ${duration.toFixed(1)}s`, [progress, duration]);

  const handleAsset = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAssetUrl(URL.createObjectURL(file));
  };

  const saveDraft = () => {
    window.localStorage.setItem("well-motion-studio-project", JSON.stringify({ preset: preset.id, duration, fps, easing, blur, scale, layers }));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const downloadProject = () => {
    const blob = new Blob([JSON.stringify({ app: "WELL Motion Graphics Template", author: "Samuel Extehines Heydemans", github: "samwhine", preset, duration, fps, easing, blur, scale, layers }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `well-motion-${preset.id}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <div className="-mx-4 -mt-6 flex min-h-[calc(100vh-64px)] flex-col bg-[#08090c] text-ink sm:-mx-6 lg:-mx-10">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0c0e13]/90 px-4 py-3 backdrop-blur-2xl sm:px-6">
      <div className="flex items-center gap-3"><Link href="/motion" className="text-sm text-ink-faint hover:text-ink">← Library</Link><div className="h-4 w-px bg-white/10" /><div className="flex items-center gap-2 text-sm font-medium"><Sparkles className="h-4 w-4 text-blue-300" />WELL Motion Studio <span className="rounded-full bg-blue-400/10 px-2 py-0.5 text-[10px] text-blue-200">BETA</span></div></div>
      <div className="flex items-center gap-2"><span className="hidden text-xs text-ink-faint sm:inline">Client-only · no upload</span><GlassButton variant="ghost" size="sm" onClick={saveDraft}><Save className="h-3.5 w-3.5" />{saved ? "Saved" : "Save draft"}</GlassButton><GlassButton variant="primary" size="sm" onClick={downloadProject}><Download className="h-3.5 w-3.5" />Export project</GlassButton></div>
    </header>

    <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_290px]">
      <aside className="border-b border-white/[0.08] bg-[#0d0f14] p-4 lg:border-b-0 lg:border-r"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-medium uppercase tracking-[0.16em] text-ink-faint">Templates</span><span className="text-[10px] text-ink-faint">{PRESETS.length} presets</span></div><div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">{PRESETS.map((item) => <button key={item.id} onClick={() => setPreset(item)} className={`motion-smooth min-w-[180px] rounded-xl border p-3 text-left lg:min-w-0 ${preset.id === item.id ? "border-blue-300/50 bg-blue-300/10" : "border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.06]"}`}><div className="mb-2 flex items-center justify-between"><span className="text-lg" style={{ color: item.accent }}>{item.icon}</span><span className="text-[10px] text-ink-faint">{item.group}</span></div><div className="text-sm font-medium text-ink">{item.name}</div><div className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-faint">{item.description}</div></button>)}</div><label className="mt-5 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/15 px-3 py-3 text-xs text-ink-muted hover:bg-white/[0.04]"><Upload className="h-4 w-4" />Upload local asset<input type="file" accept="image/*" onChange={handleAsset} className="hidden" /></label>{assetUrl && <div className="mt-3 overflow-hidden rounded-lg border border-white/10"><img src={assetUrl} alt="Uploaded local asset" className="h-20 w-full object-cover" /><div className="px-2 py-1 text-[10px] text-ink-faint">Local object URL · never uploaded</div></div>}</aside>

      <main className="flex min-w-0 flex-col bg-[radial-gradient(circle_at_50%_30%,rgba(92,126,255,.12),transparent_45%)]"><div className="flex flex-1 items-center justify-center p-5 sm:p-10"><div className="relative aspect-[9/16] w-full max-w-[340px] overflow-hidden rounded-[30px] border border-white/15 bg-[#121521] shadow-[0_35px_100px_rgba(0,0,0,.55)]" style={{ transform: `scale(${scale})`, transition: "transform 520ms var(--ease-cubic-in-out)" }}><div className="absolute inset-0 opacity-80" style={{ background: `radial-gradient(circle at ${25 + progress * 4}% ${25 + progress * 3}%, ${preset.accent}33, transparent 35%), linear-gradient(145deg,#131827,#090b12 65%)` }} /><div className="absolute inset-x-5 top-7 flex justify-between text-[10px] text-white/50"><span>9:41</span><span>▴ ▪︎ ▪︎</span></div><div className="absolute inset-x-5 bottom-12" style={{ filter: `drop-shadow(0 18px ${blur}px ${preset.accent}55)` }}><div className="rounded-[24px] border border-white/20 bg-white/[0.13] p-4 shadow-2xl backdrop-blur-2xl" style={{ transform: `translateY(${Math.sin(progress * 2) * 3}px) scale(${0.98 + Math.min(progress, 1) * 0.02})`, transition: "transform 300ms var(--ease-out-cubic)" }}><div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] text-xl text-black" style={{ background: preset.accent }}> {preset.icon} </div><div className="min-w-0 flex-1"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-white">{preset.name}</span><span className="text-[10px] text-white/45">now</span></div><div className="mt-1 text-[11px] leading-relaxed text-white/70">Your composition is ready. Smooth, editable, and built for your timeline.</div></div></div></div></div><div className="absolute inset-x-5 bottom-5 flex justify-between text-[10px] text-white/35"><span>WELL / {preset.group}</span><span>{displayTime}</span></div></div></div><div className="border-t border-white/[0.08] bg-[#0d0f14] p-4"><div className="mb-3 flex items-center gap-3"><GlassButton variant="glass" size="icon" onClick={() => setPlaying((value) => !value)} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</GlassButton><GlassButton variant="ghost" size="icon" onClick={() => { setProgress(0); setPlaying(false); }} aria-label="Reset"><RotateCcw className="h-4 w-4" /></GlassButton><span className="font-mono text-xs text-ink-faint">{displayTime}</span><span className="ml-auto text-xs text-ink-faint">{fps} fps · 1080 × 1920</span></div><input type="range" min="0" max={duration} step="0.01" value={progress} onChange={(event) => setProgress(Number(event.target.value))} className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-blue-300" /><div className="mt-3 grid grid-cols-5 gap-1">{[0, 1, 2, 3, 4].map((mark) => <div key={mark} className="h-1 rounded-full bg-white/10" style={{ opacity: progress / duration * 4 >= mark ? 1 : .4 }} />)}</div></div></main>

      <aside className="border-t border-white/[0.08] bg-[#0d0f14] p-4 lg:border-l lg:border-t-0"><div className="mb-5 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-ink-faint"><SlidersHorizontal className="h-4 w-4" />Inspector</div><section className="space-y-4"><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Duration</span><span className="font-mono text-ink">{duration.toFixed(1)}s</span></label><input type="range" min="0.5" max="120" step="0.1" value={duration} onChange={(event) => { const value = Number(event.target.value); setDuration(value); setProgress((current) => clamp(current, 0, value)); }} className="w-full accent-blue-300" /></div><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>FPS</span></label><select value={fps} onChange={(event) => setFps(Number(event.target.value))} className="w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-ink"><option value={24}>24 fps</option><option value={30}>30 fps</option><option value={60}>60 fps</option></select></div><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Ease</span></label><select value={easing} onChange={(event) => setEasing(event.target.value)} className="w-full rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-ink"><option>Cubic in / out</option><option>Spring / overshoot</option><option>Expo out</option><option>Linear</option></select></div><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Motion blur</span><span className="font-mono text-ink">{blur}px</span></label><input type="range" min="0" max="40" step="1" value={blur} onChange={(event) => setBlur(Number(event.target.value))} className="w-full accent-blue-300" /></div><div><label className="mb-2 flex justify-between text-xs text-ink-muted"><span>Preview scale</span><span className="font-mono text-ink">{Math.round(scale * 100)}%</span></label><input type="range" min="0.85" max="1.08" step="0.01" value={scale} onChange={(event) => setScale(Number(event.target.value))} className="w-full accent-blue-300" /></div></section><div className="my-6 h-px bg-white/[0.08]" /><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-ink-faint"><Layers3 className="h-4 w-4" />Layers</div><button className="text-xs text-blue-200 hover:text-white">+ Add</button></div><div className="space-y-1">{layers.map((layer) => <button key={layer.id} onClick={() => setLayers((items) => items.map((item) => item.id === layer.id ? { ...item, visible: !item.visible } : item))} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-ink-muted hover:bg-white/[0.05]"><span className={`h-2 w-2 rounded-full ${layer.visible ? "bg-blue-300" : "bg-white/15"}`} /><span className="flex-1">{layer.name}</span><span className="text-[10px] text-ink-faint">{layer.type}</span></button>)}</div><div className="mt-6 rounded-xl border border-blue-300/15 bg-blue-300/[0.05] p-3 text-xs leading-relaxed text-ink-faint"><WandSparkles className="mb-2 h-4 w-4 text-blue-200" /><b className="text-ink-muted">AE-style foundation</b><br />Keyframes, easing, blur, local assets, and export-safe composition state are kept client-side for static hosting.</div></aside>
    </div>
  </div>;
}
