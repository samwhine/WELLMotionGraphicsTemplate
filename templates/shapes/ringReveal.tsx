import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function RingRevealComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const size = Number(settings.size);
  const radius = progress * (size / 2);
  const thickness = Math.max(2, Number(settings.thickness) * (1 - progress * 0.5));

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={String(settings.color)} strokeWidth={thickness} opacity={progress > 0 ? 1 : 0} />
      </svg>
    </div>
  );
}

export const ringRevealTemplate: MotionTemplate = {
  id: "ring-reveal",
  name: "Ring Reveal",
  category: "shapes",
  description: "An outlined ring expands outward from the center, thinning as it grows — an elegant, airy reveal.",
  tags: ["ring", "shape", "reveal", "circle", "minimal"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "size", label: "Max size", type: "slider", group: "Style", default: 300, min: 100, max: 600, step: 20 },
    { key: "thickness", label: "Starting thickness", type: "slider", group: "Style", default: 20, min: 4, max: 50, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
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
  Component: RingRevealComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size);
    const radius = progress * (s / 2);
    const thickness = Math.max(2, Number(settings.thickness) * (1 - progress * 0.5));
    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.arc(size.width / 2, size.height / 2, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  },
};
