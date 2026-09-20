import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function CheckDrawComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const size = Number(settings.size);
  const showCircle = Boolean(settings.showCircle);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {showCircle && (
          <circle cx={12} cy={12} r={10} stroke={String(settings.color)} strokeWidth={1.6} opacity={0.35} />
        )}
        <path
          d="M5 13l4 4L19 7"
          pathLength={100}
          stroke={String(settings.color)}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress * 100 }}
        />
      </svg>
    </div>
  );
}

export const checkDrawTemplate: MotionTemplate = {
  id: "check-draw",
  name: "Check",
  category: "icons",
  description: "A checkmark draws itself on — for confirmations, completed steps, and approvals.",
  tags: ["check", "icon", "confirm", "success", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "showCircle", label: "Circle outline", type: "toggle", group: "Style", default: true },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.15, max: 1, step: 0.05 },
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
  Component: CheckDrawComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size);
    const scale = s / 24;
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.translate(cx - 12 * scale, cy - 12 * scale);
    ctx.scale(scale, scale);
    if (settings.showCircle) {
      ctx.beginPath();
      ctx.arc(12, 12, 10, 0, Math.PI * 2);
      ctx.strokeStyle = String(settings.color);
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Approximate the two-segment check path with proportional reveal.
    const p1 = { x: 5, y: 13 },
      p2 = { x: 9, y: 17 },
      p3 = { x: 19, y: 7 };
    const seg1 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const seg2 = Math.hypot(p3.x - p2.x, p3.y - p2.y);
    const total = seg1 + seg2;
    const drawn = total * progress;
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    if (drawn <= seg1) {
      const f = drawn / seg1;
      ctx.lineTo(p1.x + (p2.x - p1.x) * f, p1.y + (p2.y - p1.y) * f);
    } else {
      ctx.lineTo(p2.x, p2.y);
      const f = (drawn - seg1) / seg2;
      ctx.lineTo(p2.x + (p3.x - p2.x) * f, p2.y + (p3.y - p2.y) * f);
    }
    ctx.stroke();
    ctx.restore();
  },
};
