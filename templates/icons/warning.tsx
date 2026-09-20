import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function WarningComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const size = Number(settings.size);
  const pulse = progress >= 1 ? 1 + 0.06 * Math.sin((currentTime - Number(settings.delay) - Number(settings.duration)) * 4) : 1;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ transform: `scale(${progress * pulse})` }}>
        <path d="M12 3L22 20H2L12 3z" fill={String(settings.color)} fillOpacity={0.15} stroke={String(settings.color)} strokeWidth={1.6} strokeLinejoin="round" />
        <path d="M12 9v5" stroke={String(settings.color)} strokeWidth={2} strokeLinecap="round" />
        <circle cx={12} cy={17} r={1.1} fill={String(settings.color)} />
      </svg>
    </div>
  );
}

export const warningTemplate: MotionTemplate = {
  id: "warning-icon",
  name: "Warning",
  category: "icons",
  description: "A warning triangle pops in and gently pulses — for alerts, cautions, and important notices.",
  tags: ["warning", "alert", "icon", "caution", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FFB84D" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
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
        { label: "Back Out", value: "backOut" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 1.5 };
  },
  Component: WarningComponent,
  drawFrame: (ctx, settings, t, size) => {
    const delay = Number(settings.delay);
    const duration = Number(settings.duration);
    const progress = progressAt(t, delay, duration, String(settings.easing) as EasingName);
    const pulse = progress >= 1 ? 1 + 0.06 * Math.sin((t - delay - duration) * 4) : 1;
    const s = (Number(settings.size) / 24) * progress * pulse;
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = 0.15;
    ctx.fill(new Path2D("M12 3L22 20H2L12 3z"));
    ctx.globalAlpha = 1;
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "round";
    ctx.stroke(new Path2D("M12 3L22 20H2L12 3z"));
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(12, 9);
    ctx.lineTo(12, 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 17, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
