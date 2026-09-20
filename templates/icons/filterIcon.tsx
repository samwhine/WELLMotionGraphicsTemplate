import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function FilterIconComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M4 5h16l-6 8v6l-4 2v-8L4 5z"
          pathLength={100}
          fill={String(settings.color)}
          fillOpacity={0.15 * progress}
          stroke={String(settings.color)}
          strokeWidth={1.8}
          strokeLinejoin="round"
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress * 100 }}
        />
      </svg>
    </div>
  );
}

export const filterIconTemplate: MotionTemplate = {
  id: "filter-icon",
  name: "Filter",
  category: "icons",
  description: "A funnel filter icon draws itself on — for filters, sorting, and refinement controls.",
  tags: ["filter", "funnel", "icon", "sort", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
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
  Component: FilterIconComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    const path = new Path2D("M4 5h16l-6 8v6l-4 2v-8L4 5z");
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = 0.15 * progress;
    ctx.fill(path);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";
    // Real path length in this 24x24 icon space (approx sum of segment
    // lengths), unlike the DOM version's normalized pathLength=100 — canvas
    // dash arrays use actual units, not percentages.
    const perimeter = 16 + 10 + 6 + 4.47 + 8 + 10;
    ctx.setLineDash([perimeter * progress, perimeter]);
    ctx.stroke(path);
    ctx.restore();
  },
};
