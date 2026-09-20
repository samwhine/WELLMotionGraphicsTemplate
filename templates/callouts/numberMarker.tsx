import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 0 }, { time: 0.65, value: 1.15, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("number-marker", Number(settings.duration), TRACKS, Number(settings.delay));
}

function NumberMarkerComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        ref={bind("number-marker")}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: String(settings.badgeColor),
          color: String(settings.textColor),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: size * 0.45,
          fontWeight: 800,
        }}
      >
        {String(settings.number)}
      </div>
    </div>
  );
}

export const numberMarkerTemplate: MotionTemplate = {
  id: "number-marker",
  name: "Number Marker",
  category: "callouts",
  description: "A numbered circle badge pops in with a light overshoot — for step-by-step callouts and lists.",
  tags: ["number", "marker", "callout", "step", "badge"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "number", label: "Number", type: "text", group: "Text", default: "1" },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 72, min: 32, max: 160, step: 4 },
    { key: "badgeColor", label: "Badge color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "textColor", label: "Number color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: NumberMarkerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale, scale);
    ctx.fillStyle = String(settings.badgeColor);
    ctx.beginPath();
    ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `800 ${s * 0.45}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.number), 0, 0);
    ctx.restore();
  },
};
