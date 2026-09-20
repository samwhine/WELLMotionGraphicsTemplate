import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(spins: number): Track[] {
  return [
    { property: "rotation", keyframes: [{ time: 0, value: -360 * spins }, { time: 1, value: 0, easing: "cubicOut" }] },
    { property: "scale", keyframes: [{ time: 0, value: 0.3 }, { time: 0.7, value: 1.05, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.15, value: 1, easing: "linear" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("spin-transition", duration, buildTracks(Number(settings.spins)), delay);
}

function SpinTransitionComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div ref={bind("spin-transition")} style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const spinTransitionTemplate: MotionTemplate = {
  id: "spin-transition",
  name: "Spin",
  category: "transitions",
  description: "Content spins into place while scaling up from small — an energetic entrance transition.",
  tags: ["spin", "transition", "rotate", "text"],
  style: ["Playful", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "SPIN IN" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "spins", label: "Spins", type: "slider", group: "Animation", default: 0.75, min: 0.25, max: 2, step: 0.25 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.55, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: SpinTransitionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const rotation = Number(frame.rotation ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.fillText(String(settings.text), 0, 0);
    ctx.restore();
  },
};
