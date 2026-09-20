import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function InfoComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const ringProgress = Math.min(1, progress / 0.7);
  const dotProgress = Math.max(0, Math.min(1, (progress - 0.7) / 0.3));
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle
          cx={12}
          cy={12}
          r={9.5}
          pathLength={100}
          stroke={String(settings.color)}
          strokeWidth={1.8}
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - ringProgress * 100 }}
        />
        <circle cx={12} cy={8} r={1.1 * dotProgress} fill={String(settings.color)} />
        <path
          d="M12 11v6"
          stroke={String(settings.color)}
          strokeWidth={2}
          strokeLinecap="round"
          style={{ opacity: dotProgress, transform: `scaleY(${dotProgress})`, transformOrigin: "12px 11px" }}
        />
      </svg>
    </div>
  );
}

export const infoTemplate: MotionTemplate = {
  id: "info-icon",
  name: "Info",
  category: "icons",
  description: "A circle draws itself, then the 'i' mark pops in — for tips, notices, and helpful info.",
  tags: ["info", "icon", "tip", "help", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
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
  Component: InfoComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const ringProgress = Math.min(1, progress / 0.7);
    const dotProgress = Math.max(0, Math.min(1, (progress - 0.7) / 0.3));
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, -Math.PI / 2, -Math.PI / 2 + ringProgress * Math.PI * 2);
    ctx.stroke();
    if (dotProgress > 0) {
      ctx.fillStyle = String(settings.color);
      ctx.beginPath();
      ctx.arc(0, -4, 1.1 * dotProgress, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.lineTo(0, -1 + 6 * dotProgress);
      ctx.stroke();
    }
    ctx.restore();
  },
};
