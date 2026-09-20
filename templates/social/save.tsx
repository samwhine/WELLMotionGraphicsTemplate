import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 0 }, { time: 0.6, value: 1.15, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("save-bookmark", Number(settings.duration), TRACKS, Number(settings.delay));
}

function SaveComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("save-bookmark")} width={size} height={size} viewBox="0 0 24 24" fill={String(settings.color)}>
        <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
      </svg>
    </div>
  );
}

export const saveTemplate: MotionTemplate = {
  id: "save-icon",
  name: "Save",
  category: "social",
  description: "A bookmark ribbon pops in and settles with a light overshoot — for saves, bookmarks, and favorites.",
  tags: ["save", "bookmark", "social", "icon"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FFD65B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.45, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: SaveComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale * s, scale * s);
    ctx.translate(-12, -12);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"));
    ctx.restore();
  },
};
