import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function TvStaticComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const seed = Math.floor(currentTime * speed * 12) % 1000;

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <svg className="absolute inset-0 h-full w-full">
        <filter id="wt-static">
          <feTurbulence type="fractalNoise" baseFrequency={0.8} numOctaves={1} seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#wt-static)" opacity={Number(settings.intensity)} />
      </svg>
    </div>
  );
}

export const tvStaticTemplate: MotionTemplate = {
  id: "tv-static",
  name: "TV Static",
  category: "effects",
  description: "Flickering black-and-white static, like a dead broadcast channel — a raw, analog texture overlay.",
  tags: ["static", "noise", "tv", "effect", "retro"],
  style: ["Retro", "Glitch"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "intensity", label: "Intensity", type: "slider", group: "Style", default: 0.9, min: 0.2, max: 1, step: 0.05 },
    { key: "speed", label: "Flicker speed", type: "slider", group: "Animation", default: 10, min: 4, max: 24, step: 1 },
  ],
  render: () => ({ clips: [], totalDuration: 1 }),
  Component: TvStaticComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const intensity = Number(settings.intensity);
    ctx.save();
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = intensity;
    ctx.fillStyle = "#FFFFFF";
    let seed = Math.floor(t * speed * 5000);
    const dotCount = Math.floor((size.width * size.height) / 6);
    for (let i = 0; i < dotCount; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const x = seed % size.width;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const y = seed % size.height;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const brightness = seed % 2;
      ctx.globalAlpha = intensity * brightness;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    ctx.restore();
  },
};
