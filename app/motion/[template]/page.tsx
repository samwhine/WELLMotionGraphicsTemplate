"use client";
import { useEffect, useMemo, useState } from "react";
import { notFound, useParams } from "next/navigation";
import { Play, Pause, RotateCcw, Save, Sparkles } from "lucide-react";
import { registerAllTemplates } from "@/templates";
import { getTemplate, CanvasFormat, CANVAS_PRESETS, TemplateSettings } from "@/lib/motion/registry";
import { stretchClips } from "@/lib/motion/stretch";
import { useMotionPlayer } from "@/lib/motion/useMotionPlayer";
import { saveProject, getProject } from "@/lib/storage/indexeddb";
import { PreviewStage } from "@/components/preview/PreviewStage";
import { LiquidGlass } from "@/components/glass/LiquidGlass";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassTabs, GlassTabsList, GlassTabsTrigger } from "@/components/glass/GlassTabs";
import { ControlPanel } from "@/components/controls/ControlPanel";
import { ExportPanel } from "@/components/controls/ExportPanel";
registerAllTemplates();
const FORMATS: CanvasFormat[] = ["9:16", "16:9", "1:1", "4:5"];
const formatTime = (seconds: number) => `${Math.max(0, seconds).toFixed(1)}s`;

export default function TemplateDetailPage() {
  const params = useParams<{ template: string }>();
  const template = getTemplate(params.template);
  if (!template) notFound();
  const [format, setFormat] = useState<CanvasFormat>(template!.supportedFormats[0] ?? "9:16");
  const [settings, setSettings] = useState<TemplateSettings>(() => Object.fromEntries(template!.controls.map((c) => [c.key, c.default])));
  const [durationOverride, setDurationOverride] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  useEffect(() => { const projectId = new URLSearchParams(window.location.search).get("project"); if (!projectId) return; getProject(projectId).then((project) => { if (!project) return; setFormat(project.canvas); setSettings(project.settings); }); }, []);
  const canvasSize = useMemo(() => CANVAS_PRESETS[format] ?? { width: 1080, height: 1920 }, [format]);
  const baseRender = useMemo(() => template!.render(settings, canvasSize), [template, settings, canvasSize]);
  const duration = durationOverride ?? Math.max(5, baseRender.totalDuration);
  const clips = useMemo(() => stretchClips(baseRender.clips, duration / Math.max(0.1, baseRender.totalDuration)), [baseRender, duration]);
  const { bind, play, pause, seek, restart, currentTime, state } = useMotionPlayer(clips, duration, true);
  useEffect(() => { play(); }, [play, duration]);
  const handleChange = (key: string, value: string | number | boolean) => setSettings((prev) => ({ ...prev, [key]: value }));
  const handleSave = async () => { setSaveState("saving"); await saveProject({ id: crypto.randomUUID(), name: `${template!.name} project`, template: template!.id, canvas: format, settings }); setSaveState("saved"); setTimeout(() => setSaveState("idle"), 2000); };
  return <div className="flex flex-col gap-8"><div className="flex flex-col gap-1"><div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-ink-faint"><Sparkles className="h-3.5 w-3.5" />WELL Motion system</div><h1 className="text-2xl font-semibold tracking-tight text-ink">{template!.name}</h1><p className="text-ink-muted">{template!.description}</p></div><div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]"><div className="flex flex-col gap-4"><LiquidGlass level="subtle" className="flex min-h-[420px] flex-col p-0"><div className="flex items-center justify-between border-b border-line px-4 py-2.5"><GlassTabs value={format} onValueChange={(v) => setFormat(v as CanvasFormat)}><GlassTabsList>{FORMATS.filter((f) => template!.supportedFormats.includes(f)).map((f) => <GlassTabsTrigger key={f} value={f}>{f}</GlassTabsTrigger>)}</GlassTabsList></GlassTabs><span className="font-mono text-xs text-ink-faint">{canvasSize.width} × {canvasSize.height}</span></div><PreviewStage format={format} background="checkerboard" className="flex-1"><div key={`${template!.id}-${format}`} className="absolute inset-0" style={{ background: "#111214" }}><template.Component settings={settings} bind={bind} currentTime={currentTime} duration={duration} /></div></PreviewStage></LiquidGlass><LiquidGlass level="subtle" className="flex flex-col gap-4 p-4"><div className="flex flex-wrap items-center gap-3"><GlassButton variant="glass" size="icon" onClick={() => state === "playing" ? pause() : play()} aria-label={state === "playing" ? "Pause" : "Play"}>{state === "playing" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</GlassButton><GlassButton variant="ghost" size="icon" onClick={restart} aria-label="Restart"><RotateCcw className="h-4 w-4" /></GlassButton><span className="font-mono text-xs text-ink-faint">{formatTime(currentTime)} / {formatTime(duration)}</span><label className="ml-auto flex items-center gap-2 text-xs text-ink-faint">Duration<input aria-label="Timeline duration" type="number" min="0.5" max="120" step="0.1" value={durationOverride ?? Number(baseRender.totalDuration.toFixed(1))} onChange={(e) => setDurationOverride(Math.max(0.5, Math.min(120, Number(e.target.value) || 0.5)))} className="w-20 rounded-control border border-line bg-white/[0.06] px-2 py-1.5 text-right font-mono text-sm text-ink" />s</label></div><input type="range" min={0} max={duration} step={0.01} value={Math.min(currentTime, duration)} onChange={(e) => { pause(); seek(Number(e.target.value)); }} className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/[0.08] accent-accent" /><div className="flex items-center justify-between text-[11px] text-ink-faint"><span>cubic in/out · motion blur ready</span><span>0.5s — 120s</span></div></LiquidGlass></div><LiquidGlass level="subtle" className="flex h-fit flex-col gap-6 p-5"><ControlPanel controls={template!.controls} settings={settings} onChange={handleChange} /><div className="flex flex-col gap-2 border-t border-line pt-5"><GlassButton variant="glass" size="sm" onClick={handleSave}><Save className="h-3.5 w-3.5" />{saveState === "saved" ? "Saved to this device" : "Save locally"}</GlassButton><p className="text-xs text-ink-faint">Saved on this device only. No account required.</p></div><ExportPanel template={template!} settings={settings} size={canvasSize} duration={duration} /></LiquidGlass></div></div>;
}
