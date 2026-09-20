import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(startAngle: number): Track[] {
  return [
    { property: "rotation", keyframes: [{ time: 0, value: startAngle }, { time: 0.7, value: -6, easing: "cubicOut" }, { time: 1, value: 0, easing: "cubicOut" }] },
    { property: "scale", keyframes: [{ time: 0, value: 0.7 }, { time: 1, value: 1, easing: "cubicOut" }] },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.15, value: 1, easing: "linear" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("text-rotate", duration, buildTracks(Number(settings.startAngle)), delay);
}

function TextRotateComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div ref={bind("text-rotate")} style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const textRotateTemplate: MotionTemplate = {
  id: "text-rotate",
  name: "Text Rotate",
  category: "text",
  description: "Text spins in from an angle and settles level with a small overshoot — a confident, tilted entrance.",
  tags: ["text", "rotate", "tilt", "kinetic typography"],
  style: ["Playful", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "ROTATE" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "startAngle", label: "Start angle", type: "slider", group: "Animation", default: -25, min: -60, max: 60, step: 5 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: TextRotateComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const rotation = Number(frame.rotation ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.fillText(String(settings.text), 0, 0);
    ctx.restore();
  },
};
