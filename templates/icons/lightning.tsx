import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 0.6 }, { time: 0.5, value: 1.2, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.15, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("lightning", Number(settings.duration), TRACKS, Number(settings.delay));
}

function LightningComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("lightning")} width={size} height={size} viewBox="0 0 24 24" fill={String(settings.color)}>
        <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />
      </svg>
    </div>
  );
}

export const lightningTemplate: MotionTemplate = {
  id: "lightning-icon",
  name: "Lightning",
  category: "icons",
  description: "A lightning bolt pops in with a fast flash and settle — for power, speed, and energy cues.",
  tags: ["lightning", "bolt", "icon", "power", "energy"],
  style: ["Playful", "Digital"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FFD65B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.35, min: 0.15, max: 0.8, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: LightningComponent,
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
    ctx.fill(new Path2D("M13 2 4 14h6l-1 8 9-12h-6l1-8z"));
    ctx.restore();
  },
};
