import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function circleFrame(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function CirclesComponent({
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

  return (
    <div className="relative h-full w-full overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        const seed = i * 6.7;
        const x = 15 + seededRandom(seed) * 70;
        const y = 15 + seededRandom(seed + 1) * 70;
        const size = 20 + seededRandom(seed + 2) * 60;
        const scale = circleFrame(i, currentTime, stagger, duration);
        return (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              background: String(settings.color),
              opacity: 0.7,
              transform: `translate(-50%, -50%) scale(${scale})`,
            }}
          />
        );
      })}
    </div>
  );
}

export const circlesTemplate: MotionTemplate = {
  id: "circles-shape",
  name: "Circles",
  category: "shapes",
  description: "A scattered cluster of circles pops in one after another — a playful decorative accent layer.",
  tags: ["circles", "shape", "decorative", "stagger", "dots"],
  style: ["Playful", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "count", label: "Circle count", type: "slider", group: "Style", default: 8, min: 3, max: 20, step: 1 },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.08, min: 0.02, max: 0.2, step: 0.01 },
    { key: "duration", label: "Duration per circle", type: "slider", group: "Animation", default: 0.4, min: 0.15, max: 0.8, step: 0.05 },
  ],
  render: (settings) => {
    const count = Number(settings.count);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: count * stagger + duration + 0.3 };
  },
  Component: CirclesComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    ctx.save();
    ctx.fillStyle = String(settings.color);
    for (let i = 0; i < count; i++) {
      const seed = i * 6.7;
      const x = ((15 + seededRandom(seed) * 70) / 100) * size.width;
      const y = ((15 + seededRandom(seed + 1) * 70) / 100) * size.height;
      const r = ((20 + seededRandom(seed + 2) * 60) / 2) * (size.width / 1000);
      const scale = circleFrame(i, t, stagger, duration);
      if (scale <= 0.01) continue;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(x, y, r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
