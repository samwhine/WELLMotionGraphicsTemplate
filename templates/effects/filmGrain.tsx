import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

// Deterministic pseudo-random flicker (no Math.random, so drawFrame/export
// stays reproducible for the same timestamp).
function flickerAt(seconds: number, speed: number) {
  const a = Math.sin(seconds * speed * 13.1) * 43758.5453;
  return a - Math.floor(a);
}

function FilmGrainComponent({ settings, currentTime }: { settings: TemplateSettings; bind: (id: string) => (el: HTMLElement | SVGElement | null) => void; currentTime: number }) {
  const speed = Number(settings.speed);
  const seed = Math.floor(currentTime * speed * 8) % 100;
  const opacity = Number(settings.intensity) * (0.7 + 0.3 * flickerAt(currentTime, speed));

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg className="absolute inset-0 h-full w-full" style={{ opacity }}>
        <filter id="wt-grain">
          <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={2} seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.5 0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#wt-grain)" />
      </svg>
    </div>
  );
}

export const filmGrainTemplate: MotionTemplate = {
  id: "film-grain",
  name: "Film Grain",
  category: "effects",
  description: "A flickering film-grain texture overlay — layer over other footage or graphics for an analog feel.",
  tags: ["grain", "film", "noise", "effect", "texture", "vhs"],
  style: ["Retro", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Preview background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "intensity", label: "Intensity", type: "slider", group: "Style", default: 0.35, min: 0.05, max: 0.8, step: 0.05 },
    { key: "speed", label: "Flicker speed", type: "slider", group: "Animation", default: 8, min: 2, max: 24, step: 1 },
  ],
  render: () => {
    // Continuous pseudo-random flicker, not a strict periodic loop — a flat
    // 1s loop window is enough since the texture reads as constant noise.
    return { clips: [], totalDuration: 1 };
  },
  Component: FilmGrainComponent,
  drawFrame: (ctx, settings, t, size) => {
    // Canvas export approximation: dense random dots rather than the live
    // SVG feTurbulence filter (not reproducible frame-to-frame from Canvas2D
    // alone) — visually similar grain texture, same flicker envelope.
    const speed = Number(settings.speed);
    const intensity = Number(settings.intensity);
    const opacity = intensity * (0.7 + 0.3 * flickerAt(t, speed));
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = "#FFFFFF";
    const dotCount = Math.floor((size.width * size.height) / 900);
    let seed = Math.floor(t * speed * 1000);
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
