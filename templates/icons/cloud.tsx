import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "x", keyframes: [{ time: 0, value: -20 }, { time: 1, value: 0, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.3, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("cloud-icon", Number(settings.duration), TRACKS, Number(settings.delay));
}

function CloudComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("cloud-icon")} width={size} height={size} viewBox="0 0 24 24" fill={String(settings.color)}>
        <path d="M7 18a4.5 4.5 0 0 1-.4-8.98A5.5 5.5 0 0 1 17.2 8.1 4 4 0 0 1 17 16H7z" />
      </svg>
    </div>
  );
}

export const cloudTemplate: MotionTemplate = {
  id: "cloud-icon",
  name: "Cloud",
  category: "icons",
  description: "A cloud shape drifts in from the side and settles — for weather, storage, and sync cues.",
  tags: ["cloud", "weather", "icon", "storage", "sync"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: CloudComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const x = Number(frame.x ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(size.width / 2 - 12 * s + x * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M7 18a4.5 4.5 0 0 1-.4-8.98A5.5 5.5 0 0 1 17.2 8.1 4 4 0 0 1 17 16H7z"));
    ctx.restore();
  },
};
