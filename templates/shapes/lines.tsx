import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function lineProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function LinesComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.count);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const thickness = Number(settings.thickness);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden px-14">
      {Array.from({ length: count }, (_, i) => {
        const p = lineProgress(i, currentTime, stagger, duration);
        return (
          <div key={i} style={{ width: "100%", height: thickness, background: String(settings.color), transform: `scaleX(${p})`, transformOrigin: "left center", borderRadius: thickness / 2 }} />
        );
      })}
    </div>
  );
}

export const linesTemplate: MotionTemplate = {
  id: "lines-shape",
  name: "Lines",
  category: "shapes",
  description: "A stack of parallel lines draws in one after another, left to right — a minimal, rhythmic reveal.",
  tags: ["lines", "shape", "minimal", "stagger", "geometric"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "count", label: "Line count", type: "slider", group: "Style", default: 5, min: 2, max: 10, step: 1 },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 4, min: 2, max: 12, step: 1 },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.1, min: 0.02, max: 0.3, step: 0.02 },
    { key: "duration", label: "Duration per line", type: "slider", group: "Animation", default: 0.4, min: 0.15, max: 0.8, step: 0.05 },
  ],
  render: (settings) => {
    const count = Number(settings.count);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: count * stagger + duration + 0.3 };
  },
  Component: LinesComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const thickness = Number(settings.thickness);
    const gap = thickness * 3;
    const totalH = count * thickness + (count - 1) * gap;
    const w = size.width * 0.72;
    const left = (size.width - w) / 2;
    let y = size.height / 2 - totalH / 2;

    ctx.save();
    ctx.fillStyle = String(settings.color);
    for (let i = 0; i < count; i++) {
      const p = lineProgress(i, t, stagger, duration);
      ctx.fillRect(left, y, w * p, thickness);
      y += thickness + gap;
    }
    ctx.restore();
  },
};
