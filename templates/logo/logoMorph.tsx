import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function LogoMorphComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const tracking = (1 - progress) * 0.4;
  const weight = 300 + progress * 500;
  const strokeOpacity = 1 - progress;
  const fillOpacity = progress;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div style={{ position: "relative", fontSize: Number(settings.fontSize), fontWeight: weight, letterSpacing: `${tracking}em` }}>
        <span style={{ position: "absolute", inset: 0, color: "transparent", WebkitTextStroke: `1px ${String(settings.color)}`, opacity: strokeOpacity }}>
          {String(settings.text)}
        </span>
        <span style={{ color: String(settings.color), opacity: fillOpacity }}>{String(settings.text)}</span>
      </div>
    </div>
  );
}

export const logoMorphTemplate: MotionTemplate = {
  id: "logo-morph",
  name: "Logo Morph",
  category: "logo",
  description: "A wide, thin outline wordmark morphs into a tight, bold solid mark — a refined brand transformation.",
  tags: ["logo", "brand", "morph", "wordmark", "elegant"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1.2, min: 0.5, max: 2.5, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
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
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: LogoMorphComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const weight = progress > 0.5 ? "800" : "300";
    const text = String(settings.text);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `${weight} ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (progress < 0.5) {
      ctx.strokeStyle = String(settings.color);
      ctx.lineWidth = 1;
      ctx.globalAlpha = 1 - progress * 2;
      ctx.strokeText(text, size.width / 2, size.height / 2);
    } else {
      ctx.fillStyle = String(settings.color);
      ctx.globalAlpha = (progress - 0.5) * 2;
      ctx.fillText(text, size.width / 2, size.height / 2);
    }
    ctx.restore();
  },
};
