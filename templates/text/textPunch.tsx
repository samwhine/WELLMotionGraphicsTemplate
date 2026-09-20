import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  {
    property: "scale",
    keyframes: [
      { time: 0, value: 1 },
      { time: 0.15, value: 1.35, easing: "cubicOut" },
      { time: 0.35, value: 0.92, easing: "cubicIn" },
      { time: 0.55, value: 1.05, easing: "cubicOut" },
      { time: 1, value: 1, easing: "cubicOut" },
    ],
  },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("text-punch", Number(settings.duration), TRACKS, Number(settings.delay));
}

function TextPunchComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div ref={bind("text-punch")} style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const textPunchTemplate: MotionTemplate = {
  id: "text-punch",
  name: "Text Punch",
  category: "text",
  description: "Text punches forward with a quick jab, recoils, and settles — a short, percussive emphasis beat.",
  tags: ["text", "punch", "impact", "kinetic typography"],
  style: ["Playful", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "POW" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 72, min: 28, max: 180, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.45, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.2 }),
  Component: TextPunchComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    ctx.save();
    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale, scale);
    ctx.fillText(String(settings.text), 0, 0);
    ctx.restore();
  },
};
