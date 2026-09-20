import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function LightLeakComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const xPct = -30 + progress * 160;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        className="absolute inset-y-0"
        style={{
          left: `${xPct}%`,
          width: "60%",
          background: `linear-gradient(100deg, transparent, ${String(settings.leakColor)}, transparent)`,
          opacity: Number(settings.intensity),
          filter: "blur(20px)",
        }}
      />
    </div>
  );
}

export const lightLeakTemplate: MotionTemplate = {
  id: "light-leak",
  name: "Light Leak",
  category: "transitions",
  description: "A warm, hazy streak of light sweeps diagonally across the frame — a vintage film-style transition.",
  tags: ["light leak", "transition", "film", "vintage", "warm"],
  style: ["Cinematic", "Retro"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "leakColor", label: "Leak color", type: "color", group: "Style", default: "rgba(255,190,120,0.8)" },
    { key: "intensity", label: "Intensity", type: "slider", group: "Style", default: 0.8, min: 0.2, max: 1, step: 0.05 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 1.8, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "linear",
      advanced: true,
      options: [
        { label: "Linear", value: "linear" },
        { label: "Cubic In Out", value: "cubicInOut" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: LightLeakComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const xPct = -30 + progress * 160;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    const x = (xPct / 100) * size.width;
    const w = size.width * 0.6;
    const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(0.5, String(settings.leakColor));
    gradient.addColorStop(1, "transparent");
    ctx.globalAlpha = Number(settings.intensity);
    ctx.filter = "blur(20px)";
    ctx.fillStyle = gradient;
    ctx.fillRect(x, 0, w, size.height);
    ctx.restore();
  },
};
