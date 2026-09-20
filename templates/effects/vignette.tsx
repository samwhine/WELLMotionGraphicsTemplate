import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function VignetteComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const intensity = Number(settings.intensity) * progress;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.textColor), display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
        {String(settings.text)}
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ boxShadow: `inset 0 0 ${intensity}px ${intensity * 0.5}px rgba(0,0,0,0.85)` }}
      />
    </div>
  );
}

export const vignetteTemplate: MotionTemplate = {
  id: "vignette-effect",
  name: "Vignette",
  category: "effects",
  description: "A soft dark vignette closes in around the frame edges — a cinematic focus-pulling effect.",
  tags: ["vignette", "effect", "cinematic", "dark", "focus"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 48, min: 20, max: 120, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "intensity", label: "Intensity", type: "slider", group: "Style", default: 220, min: 80, max: 400, step: 10 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.3, max: 2.5, step: 0.1 },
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
  Component: VignetteComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const intensity = Number(settings.intensity) * progress;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    const text = String(settings.text);
    if (text) {
      ctx.fillStyle = String(settings.textColor);
      ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, size.width / 2, size.height / 2);
    }
    const cx = size.width / 2;
    const cy = size.height / 2;
    const outerR = Math.hypot(size.width, size.height) / 2;
    const innerR = Math.max(0, outerR - intensity);
    const gradient = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(1, "rgba(0,0,0,0.85)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.restore();
  },
};
