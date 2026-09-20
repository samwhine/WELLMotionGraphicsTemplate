import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function SearchIconComponent({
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
        <circle
          cx={10.5}
          cy={10.5}
          r={6.5}
          pathLength={100}
          stroke={String(settings.color)}
          strokeWidth={2}
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - Math.min(1, progress / 0.7) * 100 }}
        />
        <path
          d="M15.5 15.5L20 20"
          pathLength={100}
          stroke={String(settings.color)}
          strokeWidth={2}
          strokeLinecap="round"
          style={{
            strokeDasharray: 100,
            strokeDashoffset: 100 - Math.max(0, Math.min(1, (progress - 0.7) / 0.3)) * 100,
          }}
        />
      </svg>
    </div>
  );
}

export const searchIconTemplate: MotionTemplate = {
  id: "search-icon",
  name: "Search",
  category: "icons",
  description: "A magnifying glass draws its ring, then the handle — a clean search/lookup indicator.",
  tags: ["search", "icon", "find", "ui", "magnify"],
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
  Component: SearchIconComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    const ringProgress = Math.min(1, progress / 0.7);
    ctx.beginPath();
    ctx.arc(10.5, 10.5, 6.5, -Math.PI / 2, -Math.PI / 2 + ringProgress * Math.PI * 2);
    ctx.stroke();
    const handleProgress = Math.max(0, Math.min(1, (progress - 0.7) / 0.3));
    if (handleProgress > 0) {
      ctx.beginPath();
      ctx.moveTo(15.5, 15.5);
      ctx.lineTo(15.5 + (20 - 15.5) * handleProgress, 15.5 + (20 - 15.5) * handleProgress);
      ctx.stroke();
    }
    ctx.restore();
  },
};
