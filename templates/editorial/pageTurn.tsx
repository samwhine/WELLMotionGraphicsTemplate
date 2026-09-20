import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function PageTurnComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const shared: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: Number(settings.fontSize),
    fontWeight: 600,
    padding: "0 10%",
    textAlign: "center",
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backPageColor) }}>
      <div style={{ ...shared, color: String(settings.textColor) }}>{String(settings.nextText)}</div>
      <div
        style={{
          ...shared,
          color: String(settings.textColor),
          background: String(settings.pageColor),
          transformOrigin: "left center",
          transform: `scaleX(${1 - progress}) skewY(${progress * -4}deg)`,
          boxShadow: progress > 0 ? `4px 0 ${12 * progress}px rgba(0,0,0,${0.3 * (1 - progress)})` : "none",
        }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const pageTurnTemplate: MotionTemplate = {
  id: "page-turn",
  name: "Page Turn",
  category: "editorial",
  description: "One page turns away from the left edge, revealing the next — a simple editorial page transition.",
  tags: ["page", "turn", "editorial", "transition", "document"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Front text", type: "text", group: "Text", default: "Chapter One" },
    { key: "nextText", label: "Back text", type: "text", group: "Text", default: "Chapter Two" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 40, min: 20, max: 96, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#0B0C0F" },
    { key: "pageColor", label: "Front page color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "backPageColor", label: "Back page color", type: "color", group: "Style", default: "#E4E5E9" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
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
    return { clips: [], totalDuration: delay + duration + 0.5 };
  },
  Component: PageTurnComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.fillStyle = String(settings.backPageColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.nextText), size.width / 2, size.height / 2);

    const frontWidth = size.width * (1 - progress);
    if (frontWidth > 0.5) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, frontWidth, size.height);
      ctx.clip();
      ctx.fillStyle = String(settings.pageColor);
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.fillStyle = String(settings.textColor);
      ctx.globalAlpha = 1 - progress * 0.3;
      ctx.fillText(String(settings.text), size.width / 2, size.height / 2);
      ctx.restore();
    }
    ctx.restore();
  },
};
