import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function CircularProgressComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const eased = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const target = Number(settings.value);
  const percent = eased * target;
  const size = Number(settings.size);
  const thickness = Number(settings.thickness);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)" }}>
          <circle cx={50} cy={50} r={44} fill="none" stroke={String(settings.trackColor)} strokeWidth={thickness} />
          <circle
            cx={50}
            cy={50}
            r={44}
            fill="none"
            stroke={String(settings.color)}
            strokeWidth={thickness}
            strokeLinecap="round"
            pathLength={100}
            style={{ strokeDasharray: 100, strokeDashoffset: 100 - percent }}
          />
        </svg>
        {Boolean(settings.showLabel) && (
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ fontSize: size * 0.2, fontWeight: 700, color: String(settings.color) }}
          >
            {Math.round(percent)}%
          </div>
        )}
      </div>
    </div>
  );
}

export const circularProgressTemplate: MotionTemplate = {
  id: "circular-progress",
  name: "Circular Progress",
  category: "data",
  description: "A progress ring fills to a target percentage, with an optional counting label in the center.",
  tags: ["progress", "ring", "circular", "data", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "value", label: "Target %", type: "slider", group: "Text", default: 80, min: 0, max: 100, step: 1 },
    { key: "showLabel", label: "Show label", type: "toggle", group: "Text", default: true },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 180, min: 80, max: 400, step: 10 },
    { key: "color", label: "Ring color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "trackColor", label: "Track color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 8, min: 3, max: 20, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1.2, min: 0.3, max: 3, step: 0.1 },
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
    return { clips: [], totalDuration: delay + duration + 0.5 };
  },
  Component: CircularProgressComponent,
  drawFrame: (ctx, settings, t, size) => {
    const eased = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const target = Number(settings.value);
    const percent = eased * target;
    const s = Number(settings.size);
    const thickness = Number(settings.thickness);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const r = s * 0.44;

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

    if (settings.showLabel) {
      ctx.fillStyle = String(settings.color);
      ctx.font = `700 ${s * 0.2}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${Math.round(percent)}%`, cx, cy);
    }
    ctx.restore();
  },
};
