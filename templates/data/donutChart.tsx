import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function DonutChartComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const target = Number(settings.value);
  const percent = progress * target;
  const size = Number(settings.size);
  const thickness = Number(settings.thickness);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)" }}>
          <circle cx={50} cy={50} r={42} fill="none" stroke={String(settings.trackColor)} strokeWidth={thickness} />
          <circle
            cx={50}
            cy={50}
            r={42}
            fill="none"
            stroke={String(settings.color)}
            strokeWidth={thickness}
            strokeLinecap="round"
            pathLength={100}
            style={{ strokeDasharray: 100, strokeDashoffset: 100 - percent }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div style={{ fontSize: size * 0.18, fontWeight: 800, color: String(settings.color) }}>{Math.round(percent)}%</div>
          <div style={{ fontSize: size * 0.08, color: String(settings.labelColor), marginTop: 2 }}>{String(settings.label)}</div>
        </div>
      </div>
    </div>
  );
}

export const donutChartTemplate: MotionTemplate = {
  id: "donut-chart",
  name: "Donut Chart",
  category: "data",
  description: "A donut ring fills to a target percentage with a centered value and label — a compact KPI donut.",
  tags: ["donut", "chart", "data", "ring", "percentage"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "value", label: "Target %", type: "slider", group: "Text", default: 68, min: 0, max: 100, step: 1 },
    { key: "label", label: "Label", type: "text", group: "Text", default: "Completed" },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 200, min: 100, max: 400, step: 10 },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 10, min: 4, max: 24, step: 1 },
    { key: "color", label: "Ring color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "trackColor", label: "Track color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1.2, min: 0.3, max: 2.5, step: 0.1 },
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
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: DonutChartComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const target = Number(settings.value);
    const percent = progress * target;
    const s = Number(settings.size);
    const thickness = Number(settings.thickness);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const r = s * 0.42;

    ctx.save();
    ctx.strokeStyle = String(settings.trackColor);
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = String(settings.color);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (percent / 100) * Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${s * 0.18}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${Math.round(percent)}%`, cx, cy - s * 0.04);
    ctx.fillStyle = String(settings.labelColor);
    ctx.font = `400 ${s * 0.08}px Inter, system-ui, sans-serif`;
    ctx.fillText(String(settings.label), cx, cy + s * 0.12);
    ctx.restore();
  },
};
