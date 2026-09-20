import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "scaleX", keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "scaleY", keyframes: [{ time: 0, value: 0 }, { time: 0.5, value: 1, easing: "cubicOut" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("rectangle-reveal", Number(settings.duration), TRACKS, Number(settings.delay));
}

function RectangleRevealComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div ref={bind("rectangle-reveal")} className="absolute inset-0" style={{ background: String(settings.rectColor) }} />
    </div>
  );
}

export const rectangleRevealTemplate: MotionTemplate = {
  id: "rectangle-reveal",
  name: "Rectangle Reveal",
  category: "shapes",
  description: "A rectangle grows from the center — width first, then height — to fill the frame with color.",
  tags: ["rectangle", "shape", "reveal", "minimal"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "rectColor", label: "Rectangle color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: RectangleRevealComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scaleX = Number(frame.scaleX ?? 1);
    const scaleY = Number(frame.scaleY ?? 1);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scaleX, scaleY);
    ctx.fillStyle = String(settings.rectColor);
    ctx.fillRect(-size.width / 2, -size.height / 2, size.width, size.height);
    ctx.restore();
  },
};
