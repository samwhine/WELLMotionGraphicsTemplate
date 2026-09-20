import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function charFrame(index: number, seconds: number, stagger: number, duration: number, easingName: EasingName) {
  const local = seconds - index * stagger;
  if (local <= 0) return { scale: 0, opacity: 0, y: 12 };
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  const eased = getEasing(easingName)(t);
  return { scale: eased, opacity: eased, y: 12 * (1 - eased) };
}

function CharacterPopComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const text = String(settings.text);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const easing = String(settings.easing) as EasingName;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div style={{ display: "flex", fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>
        {text.split("").map((ch, i) => {
          const f = charFrame(i, currentTime, stagger, duration, easing);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                whiteSpace: "pre",
                opacity: f.opacity,
                transform: `translateY(${f.y}px) scale(${f.scale})`,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export const characterPopTemplate: MotionTemplate = {
  id: "character-pop",
  name: "Character Pop",
  category: "text",
  description: "Each letter pops in one after another with a quick bounce — energetic, granular kinetic type.",
  tags: ["text", "character", "pop", "stagger", "kinetic typography"],
  style: ["Playful", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "HELLO" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.05, min: 0.01, max: 0.15, step: 0.01 },
    { key: "duration", label: "Duration per char", type: "slider", group: "Animation", default: 0.35, min: 0.1, max: 0.8, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicOut",
      advanced: true,
      options: [
        { label: "Cubic Out", value: "cubicOut" },
        { label: "Back Out", value: "backOut" },
      ],
    },
  ],
  render: (settings) => {
    const text = String(settings.text);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: text.length * stagger + duration + 0.3 };
  },
  Component: CharacterPopComponent,
  drawFrame: (ctx, settings, t, size) => {
    const text = String(settings.text);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const easing = String(settings.easing) as EasingName;
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    const widths = text.split("").map((ch) => ctx.measureText(ch).width);
    const totalWidth = widths.reduce((a, b) => a + b, 0);
    let x = size.width / 2 - totalWidth / 2;
    ctx.fillStyle = String(settings.color);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    text.split("").forEach((ch, i) => {
      const f = charFrame(i, t, stagger, duration, easing);
      ctx.save();
      ctx.globalAlpha = f.opacity;
      ctx.translate(x + widths[i]! / 2, size.height / 2 + f.y);
      ctx.scale(f.scale, f.scale);
      ctx.fillText(ch, -widths[i]! / 2, 0);
      ctx.restore();
      x += widths[i]!;
    });
    ctx.restore();
  },
};
