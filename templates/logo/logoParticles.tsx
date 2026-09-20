import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function particleOffset(index: number, seconds: number, duration: number, spread: number) {
  const seed = index * 5.7;
  const angle = seededRandom(seed) * Math.PI * 2;
  const dist = spread * (0.5 + seededRandom(seed + 1) * 0.5);
  const t = duration <= 0 ? 1 : Math.min(1, Math.max(0, seconds / duration));
  const eased = getEasing("cubicOut")(t);
  const remaining = 1 - eased;
  return {
    x: Math.cos(angle) * dist * remaining,
    y: Math.sin(angle) * dist * remaining,
    opacity: eased,
  };
}

function LogoParticlesComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const text = String(settings.text);
  const delay = Number(settings.delay);
  const duration = Number(settings.duration);
  const local = currentTime - delay;
  const particleCount = 24;
  const spread = Number(settings.spread);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {local >= 0 &&
        Array.from({ length: particleCount }, (_, i) => {
          const p = particleOffset(i, local, duration, spread);
          return (
            <div
              key={i}
              className="absolute rounded-full"
              style={{
                width: 3,
                height: 3,
                background: String(settings.color),
                transform: `translate(${p.x}px, ${p.y}px)`,
                opacity: 1 - p.opacity,
              }}
            />
          );
        })}
      <div
        style={{
          fontSize: Number(settings.fontSize),
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: String(settings.color),
          opacity: local >= 0 ? getEasing("cubicOut")(Math.min(1, local / duration)) : 0,
        }}
      >
        {text}
      </div>
    </div>
  );
}

export const logoParticlesTemplate: MotionTemplate = {
  id: "logo-particles",
  name: "Logo Particles",
  category: "logo",
  description: "Small particles converge inward and dissolve into the wordmark — a delicate, assembling brand reveal.",
  tags: ["logo", "brand", "particles", "assemble", "wordmark"],
  style: ["Minimal", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "spread", label: "Particle spread", type: "slider", group: "Animation", default: 180, min: 60, max: 400, step: 10 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.4, max: 2, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: LogoParticlesComponent,
  drawFrame: (ctx, settings, t, size) => {
    const delay = Number(settings.delay);
    const duration = Number(settings.duration);
    const local = t - delay;
    const text = String(settings.text);
    const spread = Number(settings.spread);
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);

    if (local >= 0) {
      ctx.fillStyle = String(settings.color);
      for (let i = 0; i < 24; i++) {
        const p = particleOffset(i, local, duration, spread);
        ctx.globalAlpha = 1 - p.opacity;
        ctx.beginPath();
        ctx.arc(cx + p.x, cy + p.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = getEasing("cubicOut")(Math.min(1, local / duration));
      ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, cx, cy);
    }
    ctx.restore();
  },
};
