import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function GrainComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const seed = Math.floor(currentTime * 12);
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg className="absolute inset-0 h-full w-full" style={{ opacity: Number(settings.intensity) }}>
        <filter id="wt-photo-grain">
          <feTurbulence type="fractalNoise" baseFrequency={0.6} numOctaves={3} seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.35 0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#wt-photo-grain)" />
      </svg>
    </div>
  );
}

export const grainTemplate: MotionTemplate = {
  id: "grain-effect",
  name: "Grain",
  category: "effects",
  description: "A subtle, steady photographic grain texture overlay — softer and finer than Film Grain.",
  tags: ["grain", "texture", "effect", "photo", "subtle"],
  style: ["Minimal", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Preview background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "intensity", label: "Intensity", type: "slider", group: "Style", default: 0.2, min: 0.05, max: 0.5, step: 0.05 },
  ],
  render: () => ({ clips: [], totalDuration: 1 }),
  Component: GrainComponent,
  drawFrame: (ctx, settings, t, size) => {
    const intensity = Number(settings.intensity);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = intensity;
    ctx.fillStyle = "#FFFFFF";
    let seed = Math.floor(t * 12 * 1000);
    const dotCount = Math.floor((size.width * size.height) / 1400);
    for (let i = 0; i < dotCount; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const x = seed % size.width;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const y = seed % size.height;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.restore();
  },
};
