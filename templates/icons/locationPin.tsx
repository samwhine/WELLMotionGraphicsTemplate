import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "y", keyframes: [{ time: 0, value: -20 }, { time: 0.6, value: 0, easing: "cubicIn" }, { time: 0.8, value: -5, easing: "cubicOut" }, { time: 1, value: 0, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.15, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("location-pin", Number(settings.duration), TRACKS, Number(settings.delay));
}

function LocationPinComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("location-pin")} width={size} height={size} viewBox="0 0 24 24" fill={String(settings.color)}>
        <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
      </svg>
    </div>
  );
}

export const locationPinTemplate: MotionTemplate = {
  id: "location-pin",
  name: "Location",
  category: "icons",
  description: "A map pin drops in with a light bounce — a simple, standalone location marker icon.",
  tags: ["location", "pin", "icon", "map", "marker"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: LocationPinComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s + y * s);
    ctx.scale(s, s);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"));
    ctx.restore();
  },
};
