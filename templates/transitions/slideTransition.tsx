import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

type Direction = "left" | "right" | "up" | "down";

function buildTracks(direction: Direction, distance: number): Track[] {
  const isHorizontal = direction === "left" || direction === "right";
  const sign = direction === "right" || direction === "down" ? -1 : 1;
  const axis = isHorizontal ? "x" : "y";
  return [
    { property: axis, keyframes: [{ time: 0, value: sign * distance }, { time: 1, value: 0, easing: "cubicOut" }] },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("slide-transition", duration, buildTracks(String(settings.direction) as Direction, Number(settings.distance)), delay);
}

function SlideTransitionComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div ref={bind("slide-transition")} style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const slideTransitionTemplate: MotionTemplate = {
  id: "slide-transition",
  name: "Slide",
  category: "transitions",
  description: "Content slides in cleanly from an edge — a simple, versatile scene or slide transition.",
  tags: ["slide", "transition", "text", "minimal"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "Next slide" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    {
      key: "direction",
      label: "From direction",
      type: "select",
      group: "Animation",
      default: "left",
      options: [
        { label: "Left", value: "left" },
        { label: "Right", value: "right" },
        { label: "Up", value: "up" },
        { label: "Down", value: "down" },
      ],
    },
    { key: "distance", label: "Distance", type: "slider", group: "Animation", default: 300, min: 100, max: 700, step: 20 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.45, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: SlideTransitionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const x = Number(frame.x ?? 0);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2 + x, size.height / 2 + y);
    ctx.restore();
  },
};
