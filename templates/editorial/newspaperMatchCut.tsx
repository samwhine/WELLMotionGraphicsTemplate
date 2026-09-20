import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function NewspaperMatchCutComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const scale = 1 + progress * 7;
  const bodyOpacity = Math.max(0, 1 - progress * 3);
  const finalOpacity = Math.max(0, (progress - 0.85) / 0.15);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.pageColor) }}>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-14"
        style={{ transform: `scale(${scale})`, transformOrigin: "50% 42%" }}
      >
        <div style={{ fontFamily: "Georgia, serif", fontSize: Number(settings.fontSize), fontWeight: 900, color: String(settings.textColor), textTransform: "uppercase" }}>
          {String(settings.headline)}
        </div>
        <div style={{ opacity: bodyOpacity, display: "flex", flexDirection: "column", gap: 6, width: "80%" }}>
          {[92, 78, 85].map((w, i) => (
            <div key={i} style={{ width: `${w}%`, height: 6, background: String(settings.textColor), opacity: 0.3, borderRadius: 2 }} />
          ))}
        </div>
      </div>
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ background: String(settings.finalBg), opacity: finalOpacity }}
      >
        <div style={{ fontSize: Number(settings.fontSize) * 1.6, fontWeight: 800, color: String(settings.finalColor) }}>
          {String(settings.headline)}
        </div>
      </div>
    </div>
  );
}

export const newspaperMatchCutTemplate: MotionTemplate = {
  id: "newspaper-match-cut",
  name: "Newspaper Match Cut",
  category: "editorial",
  description: "A newspaper zooms into its headline word until it fills the frame as bold standalone text.",
  tags: ["newspaper", "match cut", "editorial", "zoom", "headline"],
  style: ["Editorial", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "headline", label: "Headline", type: "text", group: "Text", default: "VICTORY" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 34, min: 18, max: 64, step: 2 },
    { key: "textColor", label: "Newspaper text color", type: "color", group: "Text", default: "#0B0C0F" },
    { key: "pageColor", label: "Page color", type: "color", group: "Style", default: "#F1EBDD" },
    { key: "finalBg", label: "Final background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "finalColor", label: "Final text color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1.2, min: 0.5, max: 2.5, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.3, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicIn",
      advanced: true,
      options: [
        { label: "Cubic In", value: "cubicIn" },
        { label: "Expo In", value: "expoIn" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: NewspaperMatchCutComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const headline = String(settings.headline);
    ctx.save();
    ctx.fillStyle = String(settings.pageColor);
    ctx.fillRect(0, 0, size.width, size.height);

    if (progress < 0.9) {
      const scale = 1 + progress * 7;
      ctx.save();
      ctx.translate(size.width / 2, size.height * 0.42);
      ctx.scale(scale, scale);
      ctx.translate(-size.width / 2, -size.height * 0.42);
      ctx.font = `900 ${Number(settings.fontSize)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = String(settings.textColor);
      ctx.fillText(headline.toUpperCase(), size.width / 2, size.height * 0.42);
      ctx.restore();
    }

    const finalOpacity = Math.max(0, (progress - 0.85) / 0.15);
    if (finalOpacity > 0) {
      ctx.globalAlpha = finalOpacity;
      ctx.fillStyle = String(settings.finalBg);
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.fillStyle = String(settings.finalColor);
      ctx.font = `800 ${Number(settings.fontSize) * 1.6}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(headline, size.width / 2, size.height / 2);
    }
    ctx.restore();
  },
};
