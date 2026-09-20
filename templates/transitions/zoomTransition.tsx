import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(startScale: number, blurAmount: number): Track[] {
  return [
    { property: "scale", keyframes: [{ time: 0, value: startScale }, { time: 1, value: 1, easing: "cubicOut" }] },
    { property: "blur", keyframes: [{ time: 0, value: blurAmount }, { time: 1, value: 0, easing: "cubicOut" }] },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.3, value: 1, easing: "easeOut" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("zoom-transition", duration, buildTracks(Number(settings.startScale), Number(settings.blur)), delay);
}

function ZoomTransitionComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        ref={bind("zoom-transition")}
        style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.color) }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const zoomTransitionTemplate: MotionTemplate = {
  id: "zoom-transition",
  name: "Zoom Transition",
  category: "transitions",
  description: "Content zooms and sharpens into focus from an oversized, blurred start — a smooth scene transition.",
  tags: ["zoom", "transition", "blur", "focus"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "One year later" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "startScale", label: "Start scale", type: "slider", group: "Animation", default: 1.6, min: 1.1, max: 3, step: 0.1 },
    { key: "blur", label: "Blur amount", type: "slider", group: "Animation", default: 18, min: 4, max: 40, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: ZoomTransitionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.filter = `blur(${Number(frame.blur ?? 0)}px)`;
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale, scale);
    ctx.fillText(String(settings.text), 0, 0);
    ctx.restore();
  },
};
