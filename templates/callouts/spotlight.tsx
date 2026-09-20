import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function SpotlightComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const radiusPct = Number(settings.radius) * progress;
  const dimOpacity = Number(settings.dimOpacity);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.textColor) }}>
        {String(settings.text)}
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, transparent ${radiusPct}%, rgba(0,0,0,${dimOpacity}) ${radiusPct + 15}%)`,
        }}
      />
    </div>
  );
}

export const spotlightTemplate: MotionTemplate = {
  id: "spotlight",
  name: "Spotlight",
  category: "callouts",
  description: "The frame dims everywhere except a growing circle of focus — for calling attention to one spot.",
  tags: ["spotlight", "callout", "focus", "vignette", "annotation"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "here" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 48, min: 20, max: 120, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "radius", label: "Spot radius", type: "slider", group: "Style", default: 22, min: 8, max: 45, step: 1 },
    { key: "dimOpacity", label: "Dim amount", type: "slider", group: "Style", default: 0.75, min: 0.2, max: 0.95, step: 0.05 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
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
  Component: SpotlightComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const radiusPct = Number(settings.radius) * progress;
    const dimOpacity = Number(settings.dimOpacity);
    ctx.save();
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);

    const cx = size.width / 2;
    const cy = size.height / 2;
    const maxDim = Math.hypot(size.width, size.height) / 2;
    const innerR = (radiusPct / 100) * maxDim;
    const outerR = ((radiusPct + 15) / 100) * maxDim;
    const gradient = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(1, `rgba(0,0,0,${dimOpacity})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.restore();
  },
};
