import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(height: number): Track[] {
  return [
    {
      property: "y",
      keyframes: [
        { time: 0, value: -height },
        { time: 0.4, value: 0, easing: "cubicIn" },
        { time: 0.55, value: -height * 0.35, easing: "cubicOut" },
        { time: 0.7, value: 0, easing: "cubicIn" },
        { time: 0.8, value: -height * 0.12, easing: "cubicOut" },
        { time: 0.9, value: 0, easing: "cubicIn" },
        { time: 1, value: 0 },
      ],
    },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.08, value: 1, easing: "linear" }, { time: 1, value: 1 }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("text-bounce", duration, buildTracks(Number(settings.height)), delay);
}

function TextBounceComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-end justify-center overflow-hidden pb-[20%]">
      <div ref={bind("text-bounce")} style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const textBounceTemplate: MotionTemplate = {
  id: "text-bounce",
  name: "Text Bounce",
  category: "text",
  description: "Text drops in and bounces to a stop, like it landed on the baseline — playful, physical entrance.",
  tags: ["text", "bounce", "kinetic typography", "playful"],
  style: ["Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "BOING" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "height", label: "Drop height", type: "slider", group: "Animation", default: 120, min: 40, max: 300, step: 10 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.9, min: 0.4, max: 1.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: TextBounceComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(String(settings.text), size.width / 2, size.height * 0.8 + y);
    ctx.restore();
  },
};
