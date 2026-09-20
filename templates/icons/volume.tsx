import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function VolumeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const level = Number(settings.level);
  const size = Number(settings.size);
  const bars = [1, 2, 3];

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M4 9v6h4l5 5V4L8 9H4z" fill={String(settings.color)} />
        {bars.map((b) => {
          const active = b <= level;
          const barProgress = active ? Math.min(1, Math.max(0, (progress - (b - 1) * 0.2) / 0.4)) : 0;
          const r = 3 + b * 3;
          return (
            <path
              key={b}
              d={`M ${15 + r * 0.3} ${12 - r} A ${r} ${r} 0 0 1 ${15 + r * 0.3} ${12 + r}`}
              stroke={String(settings.color)}
              strokeWidth={1.6}
              strokeLinecap="round"
              fill="none"
              opacity={barProgress}
            />
          );
        })}
      </svg>
    </div>
  );
}

export const volumeTemplate: MotionTemplate = {
  id: "volume-icon",
  name: "Volume",
  category: "icons",
  description: "Sound wave arcs fill in one by one to show volume level rising — for audio and volume controls.",
  tags: ["volume", "sound", "icon", "audio", "level"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "level", label: "Volume level (0-3)", type: "slider", group: "Text", default: 3, min: 0, max: 3, step: 1 },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.2, step: 0.05 },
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
  Component: VolumeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const level = Number(settings.level);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M4 9v6h4l5 5V4L8 9H4z"));
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    [1, 2, 3].forEach((b) => {
      const active = b <= level;
      const barProgress = active ? Math.min(1, Math.max(0, (progress - (b - 1) * 0.2) / 0.4)) : 0;
      if (barProgress <= 0.01) return;
      const r = 3 + b * 3;
      ctx.globalAlpha = barProgress;
      ctx.beginPath();
      ctx.arc(15, 12, r, -Math.PI / 3, Math.PI / 3);
      ctx.stroke();
    });
    ctx.restore();
  },
};
