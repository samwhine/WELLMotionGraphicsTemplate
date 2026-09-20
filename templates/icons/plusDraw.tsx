import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function PlusDrawComponent({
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
          d="M12 5 V19 M5 12 H19"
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

export const plusDrawTemplate: MotionTemplate = {
  id: "plus-draw",
  name: "Plus",
  category: "icons",
  description: "A plus sign draws itself on, vertical then horizontal — for add, create, and expand actions.",
  tags: ["plus", "add", "icon", "ui", "create"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 0.8, step: 0.05 },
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
  Component: PlusDrawComponent,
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
    ctx.beginPath();
    const vLen = 14,
      hLen = 14;
    const total = vLen + hLen;
    const drawn = total * progress;
    if (drawn <= vLen) {
      ctx.moveTo(12, 5);
      ctx.lineTo(12, 5 + drawn);
    } else {
      ctx.moveTo(12, 5);
      ctx.lineTo(12, 19);
      const hf = drawn - vLen;
      ctx.moveTo(5, 12);
      ctx.lineTo(5 + hf, 12);
    }
    ctx.stroke();
    ctx.restore();
  },
};
