import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function charFrame(index: number, seconds: number, stagger: number, duration: number, spread: number) {
  const local = seconds - index * stagger;
  if (local <= 0) {
    const seed = index * 7.1;
    return {
      opacity: 0,
      x: (seededRandom(seed) - 0.5) * spread * 2,
      y: (seededRandom(seed + 1) - 0.5) * spread * 2,
      rotation: (seededRandom(seed + 2) - 0.5) * 180,
    };
  }
  const t = getEasing("cubicOut")(Math.min(1, local / duration));
  const seed = index * 7.1;
  const startX = (seededRandom(seed) - 0.5) * spread * 2;
  const startY = (seededRandom(seed + 1) - 0.5) * spread * 2;
  const startRot = (seededRandom(seed + 2) - 0.5) * 180;
  return { opacity: t, x: startX * (1 - t), y: startY * (1 - t), rotation: startRot * (1 - t) };
}

function LetterScatterComponent({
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
  const spread = Number(settings.spread);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div style={{ display: "flex", fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>
        {text.split("").map((ch, i) => {
          const f = charFrame(i, currentTime, stagger, duration, spread);
          return (
            <span
              key={i}
              style={{ display: "inline-block", whiteSpace: "pre", opacity: f.opacity, transform: `translate(${f.x}px, ${f.y}px) rotate(${f.rotation}deg)` }}
            >
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export const letterScatterTemplate: MotionTemplate = {
  id: "letter-scatter",
  name: "Letter Scatter",
  category: "text",
  description: "Letters fly in from scattered positions and angles to assemble into the word — energetic and chaotic.",
  tags: ["text", "letter", "scatter", "assemble", "kinetic typography"],
  style: ["Playful", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "CHAOS" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "spread", label: "Scatter spread", type: "slider", group: "Animation", default: 150, min: 50, max: 350, step: 10 },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.04, min: 0.01, max: 0.12, step: 0.01 },
    { key: "duration", label: "Duration per letter", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
  ],
  render: (settings) => {
    const text = String(settings.text);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: text.length * stagger + duration + 0.3 };
  },
  Component: LetterScatterComponent,
  drawFrame: (ctx, settings, t, size) => {
    const text = String(settings.text);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const spread = Number(settings.spread);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    const widths = text.split("").map((ch) => ctx.measureText(ch).width);
    const totalWidth = widths.reduce((a, b) => a + b, 0);
    let x = size.width / 2 - totalWidth / 2;
    ctx.fillStyle = String(settings.color);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    text.split("").forEach((ch, i) => {
      const f = charFrame(i, t, stagger, duration, spread);
      if (f.opacity > 0.01) {
        ctx.save();
        ctx.globalAlpha = f.opacity;
        ctx.translate(x + widths[i]! / 2 + f.x, size.height / 2 + f.y);
        ctx.rotate((f.rotation * Math.PI) / 180);
        ctx.fillText(ch, -widths[i]! / 2, 0);
        ctx.restore();
      }
      x += widths[i]!;
    });
    ctx.restore();
  },
};
