import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "y", keyframes: [{ time: 0, value: -6 }, { time: 0.65, value: 0, easing: "cubicOut" }, { time: 0.8, value: -2, easing: "cubicOut" }, { time: 1, value: 0, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.15, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("download-arrow", Number(settings.duration), TRACKS, Number(settings.delay));
}

function DownloadComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M4 18h16" stroke={String(settings.color)} strokeWidth={2} strokeLinecap="round" />
        <g ref={bind("download-arrow")}>
          <path d="M12 3v11M7 10l5 5 5-5" stroke={String(settings.color)} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}

export const downloadTemplate: MotionTemplate = {
  id: "download-icon",
  name: "Download",
  category: "icons",
  description: "An arrow drops down onto a tray with a light bounce — for downloads and save actions.",
  tags: ["download", "icon", "arrow", "ui", "save"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: DownloadComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(4, 18);
    ctx.lineTo(20, 18);
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(0, y);
    ctx.beginPath();
    ctx.moveTo(12, 3);
    ctx.lineTo(12, 14);
    ctx.moveTo(7, 10);
    ctx.lineTo(12, 15);
    ctx.lineTo(17, 10);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  },
};
