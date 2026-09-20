import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("shape-reveal", duration, [track("scaleX", 0, 1, "cubicOut")], delay);
}

function ShapeRevealComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        ref={bind("shape-reveal")}
        className="absolute inset-0"
        style={{ background: String(settings.shapeColor), transformOrigin: "left center" }}
      />
    </div>
  );
}

export const shapeRevealTemplate: MotionTemplate = {
  id: "shape-reveal",
  name: "Shape Reveal",
  category: "shapes",
  description: "A solid rectangle wipes in from the left to fill the frame — a simple, flexible reveal block.",
  tags: ["shape", "reveal", "rectangle", "wipe", "minimal"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "shapeColor", label: "Shape color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: ShapeRevealComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scaleX = Number(frame.scaleX ?? 1);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.shapeColor);
    ctx.fillRect(0, 0, size.width * scaleX, size.height);
    ctx.restore();
  },
};
