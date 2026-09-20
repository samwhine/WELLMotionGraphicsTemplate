import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function puffFrame(index: number, seconds: number, duration: number) {
  const seed = index * 4.3;
  const xBase = 30 + seededRandom(seed) * 40;
  const speed = 0.7 + seededRandom(seed + 1) * 0.6;
  const progress = ((seconds / duration) * speed + seededRandom(seed + 2)) % 1;
  const x = xBase + Math.sin(progress * Math.PI * 2 + seed) * 8;
  const y = 100 - progress * 110;
  const scale = 0.5 + progress * 1.2;
  const opacity = Math.sin(progress * Math.PI) * 0.5;
  return { x, y, scale, opacity };
}

function SmokeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.count);
  const duration = Number(settings.duration);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {Array.from({ length: count }, (_, i) => {
        const p = puffFrame(i, currentTime, duration);
        return (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: 120,
              height: 120,
              background: String(settings.smokeColor),
              opacity: p.opacity,
              transform: `translate(-50%, -50%) scale(${p.scale})`,
              filter: "blur(30px)",
            }}
          />
        );
      })}
    </div>
  );
}

export const smokeTemplate: MotionTemplate = {
  id: "smoke-background",
  name: "Smoke",
  category: "backgrounds",
  description: "Soft translucent smoke puffs drift upward and dissipate on a loop — a moody, atmospheric backdrop.",
  tags: ["smoke", "background", "loop", "atmospheric", "ambient"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "smokeColor", label: "Smoke color", type: "color", group: "Style", default: "rgba(255,255,255,0.4)" },
    { key: "count", label: "Puff count", type: "slider", group: "Style", default: 6, min: 3, max: 14, step: 1 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 6, min: 3, max: 15, step: 1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 6;
    return { clips: [], totalDuration: duration };
  },
  Component: SmokeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const duration = Number(settings.duration);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.filter = "blur(30px)";
    ctx.fillStyle = String(settings.smokeColor);
    for (let i = 0; i < count; i++) {
      const p = puffFrame(i, t, duration);
      ctx.globalAlpha = p.opacity;
      const cx = (p.x / 100) * size.width;
      const cy = (p.y / 100) * size.height;
      const r = 60 * p.scale;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
