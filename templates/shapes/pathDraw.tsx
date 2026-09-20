import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

const PATH_D = "M5 80 C 20 20, 40 90, 55 40 S 85 10, 95 55";

function PathDrawComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <svg width="80%" height="50%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path
          d={PATH_D}
          pathLength={100}
          fill="none"
          stroke={String(settings.color)}
          strokeWidth={Number(settings.thickness)}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress * 100 }}
        />
      </svg>
    </div>
  );
}

export const pathDrawTemplate: MotionTemplate = {
  id: "path-draw",
  name: "Path Draw",
  category: "shapes",
  description: "A freeform organic curve draws itself across the frame — a flexible line accent or connector.",
  tags: ["path", "line", "shape", "draw", "organic"],
  style: ["Minimal", "Hand-drawn"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 3, min: 1, max: 10, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicInOut",
      advanced: true,
      options: [
        { label: "Cubic In Out", value: "cubicInOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: PathDrawComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    // Approximate the SVG path with sampled cubic/S-curve points scaled to canvas.
    const w = size.width * 0.8;
    const h = size.height * 0.5;
    const left = (size.width - w) / 2;
    const top = (size.height - h) / 2;
    const p0 = { x: 5, y: 80 },
      c1 = { x: 20, y: 20 },
      c2 = { x: 40, y: 90 },
      p1 = { x: 55, y: 40 },
      c3 = { x: 70, y: -10 },
      c4 = { x: 85, y: 10 },
      p2 = { x: 95, y: 55 };
    const steps = 60;
    const drawnSteps = Math.round(steps * progress);
    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = Number(settings.thickness);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= drawnSteps; i++) {
      const u = i / steps;
      let x: number, y: number;
      if (u <= 0.5) {
        const v = u / 0.5;
        x = bezier(p0.x, c1.x, c2.x, p1.x, v);
        y = bezier(p0.y, c1.y, c2.y, p1.y, v);
      } else {
        const v = (u - 0.5) / 0.5;
        x = bezier(p1.x, c3.x, c4.x, p2.x, v);
        y = bezier(p1.y, c3.y, c4.y, p2.y, v);
      }
      const px = left + (x / 100) * w;
      const py = top + (y / 100) * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  },
};

function bezier(p0: number, p1: number, p2: number, p3: number, t: number) {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}
