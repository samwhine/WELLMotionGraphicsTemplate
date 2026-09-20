import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function parseValues(raw: string): number[] {
  return raw
    .split(",")
    .map((v) => Number(v.trim()))
    .filter((v) => !Number.isNaN(v));
}

function LineChartComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const values = parseValues(String(settings.values));
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;

  const points = values.map((v, i) => ({
    x: (i / (values.length - 1)) * 100,
    y: 100 - ((v - min) / range) * 100,
  }));
  const visibleCount = Math.max(1, Math.ceil(points.length * progress));
  const visible = points.slice(0, visibleCount);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-14">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-[55%] w-full">
        <polyline
          points={visible.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="none"
          stroke={String(settings.color)}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {visible.length > 0 && <circle cx={visible[visible.length - 1]!.x} cy={visible[visible.length - 1]!.y} r={2.2} fill={String(settings.color)} />}
      </svg>
    </div>
  );
}

export const lineChartTemplate: MotionTemplate = {
  id: "line-chart",
  name: "Line Chart",
  category: "data",
  description: "A line chart draws itself from left to right across the data points — a clean animated trend line.",
  tags: ["line", "chart", "data", "graph", "trend"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "values", label: "Values (comma-separated)", type: "text", group: "Text", default: "10, 25, 18, 40, 35, 60, 52, 78" },
    { key: "color", label: "Line color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.3, max: 2.5, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "linear",
      advanced: true,
      options: [
        { label: "Linear", value: "linear" },
        { label: "Cubic Out", value: "cubicOut" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: LineChartComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const values = parseValues(String(settings.values));
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const range = max - min || 1;
    const chartW = size.width * 0.72;
    const chartH = size.height * 0.55;
    const left = (size.width - chartW) / 2;
    const top = (size.height - chartH) / 2;

    const points = values.map((v, i) => ({
      x: left + (i / (values.length - 1)) * chartW,
      y: top + chartH - ((v - min) / range) * chartH,
    }));
    const visibleCount = Math.max(1, Math.ceil(points.length * progress));
    const visible = points.slice(0, visibleCount);

    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    visible.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    if (visible.length > 0) {
      const last = visible[visible.length - 1]!;
      ctx.fillStyle = String(settings.color);
      ctx.beginPath();
      ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
