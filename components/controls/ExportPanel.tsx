"use client";
import { useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { exportMotionToWebM, ExportHandle, ExportProgress } from "@/lib/motion/exportMotion";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassProgress } from "@/components/glass/GlassProgress";

export function ExportPanel({ template, settings, size, duration }: { template: MotionTemplate; settings: TemplateSettings; size: { width: number; height: number }; duration: number }) {
  const [fps, setFps] = useState(60);
  const [scale, setScale] = useState(1);
  const [progress, setProgress] = useState<ExportProgress>({ state: "idle", progress: 0, detail: "" });
  const handleRef = useRef<ExportHandle | null>(null);
  const canExport = Boolean(template.drawFrame);
  const exportSize = { width: Math.round(size.width * scale), height: Math.round(size.height * scale) };
  const startExport = () => { handleRef.current = exportMotionToWebM({ template, settings, size: exportSize, duration, fps, background: "#101114", onProgress: setProgress }); };
  const cancel = () => handleRef.current?.cancel();
  const busy = progress.state === "preparing" || progress.state === "rendering" || progress.state === "finalizing";
  const reset = () => setProgress({ state: "idle", progress: 0, detail: "" });
  return <div className="flex flex-col gap-3 border-t border-line pt-5"><div className="text-xs font-medium uppercase tracking-wide text-ink-faint">Export master</div><div className="grid grid-cols-2 gap-2"><label className="flex flex-col gap-1 text-xs text-ink-faint">Frame rate<select value={fps} onChange={(e) => setFps(Number(e.target.value))} className="rounded-control border border-line bg-white/[0.06] px-2 py-2 text-sm text-ink"><option value={24}>24 fps</option><option value={30}>30 fps</option><option value={60}>60 fps</option></select></label><label className="flex flex-col gap-1 text-xs text-ink-faint">Resolution<select value={scale} onChange={(e) => setScale(Number(e.target.value))} className="rounded-control border border-line bg-white/[0.06] px-2 py-2 text-sm text-ink"><option value={0.5}>50% · preview</option><option value={1}>100% · {size.width}×{size.height}</option><option value={2}>200% · high</option></select></label></div>{progress.state === "idle" || progress.state === "cancelled" ? <><GlassButton variant="primary" onClick={startExport} disabled={!canExport}><Download className="h-4 w-4" />Export WebM · {fps}fps</GlassButton>{!canExport && <p className="text-xs text-ink-faint">This template doesn&rsquo;t support canvas export yet.</p>}{progress.state === "cancelled" && <p className="text-xs text-ink-faint">Export cancelled.</p>}</> : busy ? <div className="flex flex-col gap-3"><GlassProgress value={progress.progress} label={progress.state === "rendering" ? "Rendering" : "Preparing"} detail={progress.detail} /><GlassButton variant="ghost" size="sm" onClick={cancel} className="self-start"><X className="h-3.5 w-3.5" />Cancel</GlassButton></div> : progress.state === "complete" ? <div className="flex flex-col gap-3"><p className="text-sm text-ink">Your {fps}fps export is ready.</p><a href={progress.detail} download={`${template.id}-${fps}fps.webm`}><GlassButton variant="primary"><Download className="h-4 w-4" />Download WebM</GlassButton></a><GlassButton variant="ghost" size="sm" onClick={reset}>Export again</GlassButton></div> : <div className="flex flex-col gap-3"><p className="text-sm text-ink">We couldn&rsquo;t process this export.</p><p className="text-xs text-ink-faint">{progress.error}</p><GlassButton variant="glass" size="sm" onClick={reset}>Try again</GlassButton></div>}</div>;
}
