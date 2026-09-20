import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function wordFrame(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return { y: -40, opacity: 0 };
  const t = getEasing("cubicOut")(Math.min(1, local / duration));
  return { y: -40 * (1 - t), opacity: t };
}

function WordCascadeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const words = String(settings.text).split(" ");
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);

  return (
    <div className="flex h-full w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 overflow-hidden px-14">
      {words.map((w, i) => {
        const f = wordFrame(i, currentTime, stagger, duration);
        return (
          <span
            key={i}
            style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.color), opacity: f.opacity, transform: `translateY(${f.y}px)`, display: "inline-block" }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
}

export const wordCascadeTemplate: MotionTemplate = {
  id: "word-cascade",
  name: "Word Cascade",
  category: "text",
  description: "Words fall from above one after another and settle into a sentence — a gentle, readable build-in.",
  tags: ["text", "cascade", "words", "stagger", "kinetic typography"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "Every word finds its place" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 48, min: 20, max: 100, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.15, min: 0.05, max: 0.4, step: 0.05 },
    { key: "duration", label: "Duration per word", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.8, step: 0.05 },
  ],
  render: (settings) => {
    const words = String(settings.text).split(" ");
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: words.length * stagger + duration + 0.3 };
  },
  Component: WordCascadeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const words = String(settings.text).split(" ");
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const gap = fontSize * 0.35;
    const widths = words.map((w) => ctx.measureText(w).width);
    const totalWidth = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
    let x = size.width / 2 - totalWidth / 2;
    ctx.fillStyle = String(settings.color);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    words.forEach((w, i) => {
      const f = wordFrame(i, t, stagger, duration);
      ctx.globalAlpha = f.opacity;
      ctx.fillText(w, x, size.height / 2 + f.y);
      x += widths[i]! + gap;
    });
    ctx.restore();
  },
};
