import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function HighlightSweepComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const text = String(settings.text);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div style={{ position: "relative", fontSize: Number(settings.fontSize), fontWeight: 800 }}>
        <span style={{ color: String(settings.color) }}>{text}</span>
        <span
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `linear-gradient(100deg, transparent 40%, ${String(settings.shineColor)} 50%, transparent 60%)`,
            backgroundSize: "250% 100%",
            backgroundPosition: `${100 - progress * 200}% 0`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {text}
        </span>
      </div>
    </div>
  );
}

export const highlightSweepTemplate: MotionTemplate = {
  id: "highlight-sweep",
  name: "Highlight Sweep",
  category: "text",
  description: "A bright diagonal shine sweeps once across the text — a subtle, premium shimmer effect.",
  tags: ["text", "sweep", "shine", "shimmer", "premium"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "PREMIUM" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "shineColor", label: "Shine color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.9, min: 0.4, max: 1.8, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.2, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicInOut",
      advanced: true,
      options: [
        { label: "Cubic In Out", value: "cubicInOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: HighlightSweepComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = String(settings.color);
    ctx.fillText(text, size.width / 2, size.height / 2);

    const metrics = ctx.measureText(text);
    const left = size.width / 2 - metrics.width / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left - 4, size.height / 2 - fontSize, metrics.width + 8, fontSize * 2);
    ctx.clip();
    const sweepX = left + (progress * 2 - 0.5) * metrics.width;
    const gradient = ctx.createLinearGradient(sweepX - fontSize, 0, sweepX + fontSize, 0);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(0.5, String(settings.shineColor));
    gradient.addColorStop(1, "transparent");
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = gradient;
    ctx.fillRect(left - 4, size.height / 2 - fontSize, metrics.width + 8, fontSize * 2);
    ctx.restore();
    ctx.restore();
  },
};
