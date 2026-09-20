import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function NoiseGradientComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const angle = (currentTime * speed) % 360;
  const seed = Math.floor(currentTime * 8);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="absolute inset-0" style={{ background: `linear-gradient(${angle}deg, ${String(settings.colorA)}, ${String(settings.colorB)})` }} />
      <svg className="absolute inset-0 h-full w-full" style={{ opacity: Number(settings.noiseAmount), mixBlendMode: "overlay" }}>
        <filter id="wt-noise-gradient">
          <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={2} seed={seed} stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#wt-noise-gradient)" />
      </svg>
    </div>
  );
}

export const noiseGradientTemplate: MotionTemplate = {
  id: "noise-gradient",
  name: "Noise Gradient",
  category: "backgrounds",
  description: "A slowly rotating gradient with a fine grain texture blended in — an organic, film-like color wash.",
  tags: ["noise", "gradient", "background", "loop", "texture"],
  style: ["Minimal", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "colorA", label: "Color A", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "colorB", label: "Color B", type: "color", group: "Style", default: "#1A1A2E" },
    { key: "noiseAmount", label: "Noise amount", type: "slider", group: "Style", default: 0.3, min: 0.05, max: 0.6, step: 0.05 },
    { key: "speed", label: "Rotation speed", type: "slider", group: "Animation", default: 20, min: 5, max: 60, step: 5 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 20;
    return { clips: [], totalDuration: 360 / speed };
  },
  Component: NoiseGradientComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const angleDeg = (t * speed) % 360;
    const rad = (angleDeg * Math.PI) / 180;
    const cx = size.width / 2;
    const cy = size.height / 2;
    const len = Math.hypot(size.width, size.height) / 2;
    const gradient = ctx.createLinearGradient(cx - Math.cos(rad) * len, cy - Math.sin(rad) * len, cx + Math.cos(rad) * len, cy + Math.sin(rad) * len);
    gradient.addColorStop(0, String(settings.colorA));
    gradient.addColorStop(1, String(settings.colorB));
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);

    ctx.globalAlpha = Number(settings.noiseAmount) * 0.5;
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = "#808080";
    let seed = Math.floor(t * 8 * 1000);
    const dotCount = Math.floor((size.width * size.height) / 800);
    for (let i = 0; i < dotCount; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const x = seed % size.width;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const y = seed % size.height;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const bright = seed % 2 === 0;
      ctx.fillStyle = bright ? "#FFFFFF" : "#000000";
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.restore();
  },
};
