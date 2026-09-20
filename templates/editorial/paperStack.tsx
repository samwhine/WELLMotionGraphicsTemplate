import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function cardFrame(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return { progress: 0 };
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return { progress: getEasing("cubicOut")(t) };
}

function PaperStackComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.count);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const spread = Number(settings.spread);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        const { progress } = cardFrame(i, currentTime, stagger, duration);
        const targetAngle = (i - (count - 1) / 2) * spread;
        const angle = targetAngle * progress;
        const y = -progress * 10;
        return (
          <div
            key={i}
            className="absolute"
            style={{
              width: "34%",
              height: "50%",
              background: String(settings.cardColor),
              borderRadius: 10,
              border: `1px solid ${String(settings.borderColor)}`,
              transform: `rotate(${angle}deg) translateY(${y}%)`,
              transformOrigin: "bottom center",
              boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
            }}
          />
        );
      })}
    </div>
  );
}

export const paperStackTemplate: MotionTemplate = {
  id: "paper-stack",
  name: "Paper Stack",
  category: "editorial",
  description: "A stack of paper cards fans out like a hand of cards being spread — for options, documents, or choices.",
  tags: ["paper", "stack", "editorial", "cards", "fan"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "count", label: "Card count", type: "slider", group: "Style", default: 4, min: 2, max: 7, step: 1 },
    { key: "cardColor", label: "Card color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "borderColor", label: "Border color", type: "color", group: "Style", default: "rgba(0,0,0,0.1)" },
    { key: "spread", label: "Fan spread (deg)", type: "slider", group: "Animation", default: 12, min: 4, max: 30, step: 1 },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.08, min: 0.02, max: 0.2, step: 0.01 },
    { key: "duration", label: "Duration per card", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
  ],
  render: (settings) => {
    const count = Number(settings.count);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: count * stagger + duration + 0.3 };
  },
  Component: PaperStackComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const spread = Number(settings.spread);
    const w = size.width * 0.34;
    const h = size.height * 0.5;
    const cx = size.width / 2;
    const cy = size.height / 2 + h / 2;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const { progress } = cardFrame(i, t, stagger, duration);
      const targetAngle = (i - (count - 1) / 2) * spread;
      const angle = (targetAngle * progress * Math.PI) / 180;
      const yOff = (-progress * 10 * h) / 100;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.translate(0, yOff);
      ctx.fillStyle = String(settings.cardColor);
      const r = 10;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + r, -h);
      ctx.arcTo(w / 2, -h, w / 2, 0, r);
      ctx.arcTo(w / 2, 0, -w / 2, 0, r);
      ctx.arcTo(-w / 2, 0, -w / 2, -h, r);
      ctx.arcTo(-w / 2, -h, w / 2, -h, r);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },
};
