import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function XDrawComponent({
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
          d="M6 6 L18 18 M18 6 L6 18"
          pathLength={100}
          stroke={String(settings.color)}
          strokeWidth={2.6}
          strokeLinecap="round"
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress * 100 }}
        />
      </svg>
    </div>
  );
}

export const xDrawTemplate: MotionTemplate = {
  id: "x-draw",
  name: "X",
  category: "icons",
  description: "An X draws itself on, one stroke then the other — for dismiss, cancel, or close moments.",
  tags: ["x", "close", "cancel", "icon", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.35, min: 0.15, max: 1, step: 0.05 },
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
  Component: XDrawComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size);
    const scale = s / 24;
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.translate(cx - 12 * scale, cy - 12 * scale);
    ctx.scale(scale, scale);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    const each = 0.5;
    ctx.beginPath();
    if (progress <= each) {
      const f = progress / each;
      ctx.moveTo(6, 6);
      ctx.lineTo(6 + (18 - 6) * f, 6 + (18 - 6) * f);
    } else {
      ctx.moveTo(6, 6);
      ctx.lineTo(18, 18);
      const f = (progress - each) / each;
      ctx.moveTo(18, 6);
      ctx.lineTo(18 + (6 - 18) * f, 6 + (18 - 6) * f);
    }
    ctx.stroke();
    ctx.restore();
  },
};
