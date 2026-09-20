import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function EyeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const size = Number(settings.size);
  const openness = Math.sin(progress * Math.PI * 0.5);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d={`M2 12 Q12 ${12 - 8 * openness} 22 12 Q12 ${12 + 8 * openness} 2 12 Z`}
          stroke={String(settings.color)}
          strokeWidth={1.6}
          fill={String(settings.color)}
          fillOpacity={0.1}
        />
        {openness > 0.3 && <circle cx={12} cy={12} r={3 * openness} fill={String(settings.color)} />}
      </svg>
    </div>
  );
}

export const eyeTemplate: MotionTemplate = {
  id: "eye-icon",
  name: "Eye",
  category: "icons",
  description: "An eye blinks open from a closed line — for visibility, preview, and 'watching' states.",
  tags: ["eye", "visibility", "icon", "preview", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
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
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: EyeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const openness = Math.sin(progress * Math.PI * 0.5);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.moveTo(2, 12);
    ctx.quadraticCurveTo(12, 12 - 8 * openness, 22, 12);
    ctx.quadraticCurveTo(12, 12 + 8 * openness, 2, 12);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    if (openness > 0.3) {
      ctx.beginPath();
      ctx.arc(12, 12, 3 * openness, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
