import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

// Deterministic pseudo-random per-particle seed (no Math.random — keeps
// live preview and canvas export identical at any timestamp).
function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function particlePosition(index: number, seconds: number, duration: number) {
  const seed = index * 7.13;
  const xPct = seededRandom(seed) * 100;
  const speedFactor = 0.6 + seededRandom(seed + 1) * 0.8;
  const startOffset = seededRandom(seed + 2);
  const progress = ((seconds / duration) * speedFactor + startOffset) % 1;
  const yPct = 100 - progress * 100;
  const opacity = Math.sin(progress * Math.PI); // fades in, fades out at top
  const sizePx = 2 + seededRandom(seed + 3) * 4;
  return { xPct, yPct, opacity, sizePx };
}

function ParticlesComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.count);
  const duration = Number(settings.duration);
  const particles = Array.from({ length: count }, (_, i) => particlePosition(i, currentTime, duration));

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {particles.map((p, i) => (
        <div
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${p.xPct}%`,
            top: `${p.yPct}%`,
            width: p.sizePx,
            height: p.sizePx,
            background: String(settings.color),
            opacity: p.opacity,
          }}
        />
      ))}
    </div>
  );
}

export const particlesTemplate: MotionTemplate = {
  id: "particles-background",
  name: "Particles",
  category: "backgrounds",
  description: "Small dots drift gently upward and fade, looping seamlessly — a soft ambient backdrop.",
  tags: ["particles", "background", "loop", "dots", "ambient"],
  style: ["Minimal", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "color", label: "Particle color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "count", label: "Particle count", type: "slider", group: "Style", default: 30, min: 10, max: 80, step: 5 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 4, min: 2, max: 10, step: 0.5 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 4;
    return { clips: [], totalDuration: duration };
  },
  Component: ParticlesComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const duration = Number(settings.duration);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.color);
    for (let i = 0; i < count; i++) {
      const p = particlePosition(i, t, duration);
      ctx.globalAlpha = p.opacity;
      ctx.beginPath();
      ctx.arc((p.xPct / 100) * size.width, (p.yPct / 100) * size.height, p.sizePx / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
