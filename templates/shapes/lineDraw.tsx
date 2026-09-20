import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function LineDrawComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const wavy = String(settings.style) === "wavy";
  const d = wavy ? "M 2 50 Q 25 20, 50 50 T 98 50" : "M 2 50 L 98 50";

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <svg width="100%" height="30%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path
          d={d}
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

export const lineDrawTemplate: MotionTemplate = {
  id: "line-draw",
  name: "Line Draw",
  category: "shapes",
  description: "A straight or wavy line draws itself across the frame — a minimal divider or accent motion.",
  tags: ["line", "draw", "shape", "divider", "minimal"],
  style: ["Minimal", "Hand-drawn"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    {
      key: "style",
      label: "Style",
      type: "select",
      group: "Style",
      default: "straight",
      options: [
        { label: "Straight", value: "straight" },
        { label: "Wavy", value: "wavy" },
      ],
    },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 3, min: 1, max: 10, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicOut",
      advanced: true,
      options: [
        { label: "Cubic Out", value: "cubicOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: LineDrawComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const wavy = String(settings.style) === "wavy";
    const margin = size.width * 0.1;
    const w = size.width - margin * 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = Number(settings.thickness);
    ctx.lineCap = "round";
    ctx.beginPath();
    const steps = 40;
    const drawnSteps = Math.round(steps * progress);
    for (let i = 0; i <= drawnSteps; i++) {
      const f = i / steps;
      const x = margin + w * f;
      const y = wavy ? cy + Math.sin(f * Math.PI * 2) * size.height * 0.12 : cy;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  },
};
