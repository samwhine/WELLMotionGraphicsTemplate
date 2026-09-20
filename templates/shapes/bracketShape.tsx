import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return {
    left: makeClip("bracket-left", duration, [track("x", -60, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay),
    right: makeClip("bracket-right", duration, [track("x", 60, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay),
  };
}

function BracketShapeComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const thickness = Number(settings.thickness);
  const color = String(settings.color);
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden px-6">
      <svg ref={bind("bracket-left")} width={60} height={160} viewBox="0 0 60 160" style={{ position: "absolute", left: "6%" }}>
        <path d="M50 10 Q10 10 10 80 Q10 150 50 150" fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round" />
      </svg>
      <svg ref={bind("bracket-right")} width={60} height={160} viewBox="0 0 60 160" style={{ position: "absolute", right: "6%" }}>
        <path d="M10 10 Q50 10 50 80 Q50 150 10 150" fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round" />
      </svg>
    </div>
  );
}

export const bracketShapeTemplate: MotionTemplate = {
  id: "bracket-shape",
  name: "Brackets",
  category: "shapes",
  description: "Large curved brackets slide in from both edges to frame the content — a bold, symmetrical frame.",
  tags: ["brackets", "shape", "frame", "minimal"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 8, min: 3, max: 20, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { left, right } = buildClips(settings);
    return { clips: [left, right], totalDuration: (left.delay ?? 0) + left.duration + 0.3 };
  },
  Component: BracketShapeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { left, right } = buildClips(settings);
    const lf = sampleClip(left, t);
    const rf = sampleClip(right, t);
    const thickness = Number(settings.thickness);
    const color = String(settings.color);
    const h = size.height * 0.6;
    const top = size.height / 2 - h / 2;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.lineCap = "round";

    ctx.globalAlpha = Number(lf.opacity ?? 1);
    const lx = size.width * 0.1 + Number(lf.x ?? 0);
    ctx.beginPath();
    ctx.moveTo(lx + 30, top);
    ctx.quadraticCurveTo(lx, top, lx, top + h / 2);
    ctx.quadraticCurveTo(lx, top + h, lx + 30, top + h);
    ctx.stroke();

    ctx.globalAlpha = Number(rf.opacity ?? 1);
    const rx = size.width * 0.9 + Number(rf.x ?? 0);
    ctx.beginPath();
    ctx.moveTo(rx - 30, top);
    ctx.quadraticCurveTo(rx, top, rx, top + h / 2);
    ctx.quadraticCurveTo(rx, top + h, rx - 30, top + h);
    ctx.stroke();
    ctx.restore();
  },
};
