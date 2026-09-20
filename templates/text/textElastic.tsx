import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(): Track[] {
  return [
    {
      property: "scaleX",
      keyframes: [
        { time: 0, value: 0.3 },
        { time: 0.4, value: 1.15, easing: "cubicOut" },
        { time: 0.55, value: 0.9, easing: "cubicOut" },
        { time: 0.7, value: 1.05, easing: "cubicOut" },
        { time: 0.85, value: 0.98, easing: "cubicOut" },
        { time: 1, value: 1, easing: "cubicOut" },
      ],
    },
    {
      property: "scaleY",
      keyframes: [
        { time: 0, value: 1.6 },
        { time: 0.4, value: 0.9, easing: "cubicOut" },
        { time: 0.55, value: 1.08, easing: "cubicOut" },
        { time: 0.7, value: 0.97, easing: "cubicOut" },
        { time: 0.85, value: 1.02, easing: "cubicOut" },
        { time: 1, value: 1, easing: "cubicOut" },
      ],
    },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.1, value: 1, easing: "linear" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("text-elastic", duration, buildTracks(), delay);
}

function TextElasticComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div ref={bind("text-elastic")} style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const textElasticTemplate: MotionTemplate = {
  id: "text-elastic",
  name: "Text Elastic",
  category: "text",
  description: "Text springs in with an exaggerated elastic wobble before settling — bouncy, rubbery, and playful.",
  tags: ["text", "elastic", "spring", "bounce", "kinetic typography"],
  style: ["Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "BOING!" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.9, min: 0.4, max: 1.8, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: TextElasticComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scaleX = Number(frame.scaleX ?? 1);
    const scaleY = Number(frame.scaleY ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scaleX, scaleY);
    ctx.fillText(String(settings.text), 0, 0);
    ctx.restore();
  },
};
