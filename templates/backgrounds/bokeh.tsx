import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function bokehFrame(index: number, seconds: number, speed: number) {
  const seed = index * 3.9;
  const baseX = seededRandom(seed) * 100;
  const baseY = seededRandom(seed + 1) * 100;
  const angle = seconds * speed * (0.3 + seededRandom(seed + 2) * 0.5) + seed;
  const x = baseX + Math.sin(angle) * 8;
  const y = baseY + Math.cos(angle * 0.7) * 8;
  const size = 20 + seededRandom(seed + 3) * 60;
  const opacity = 0.2 + seededRandom(seed + 4) * 0.4;
  return { x, y, size, opacity };
}

function BokehComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.count);
  const speed = Number(settings.speed);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {Array.from({ length: count }, (_, i) => {
        const b = bokehFrame(i, currentTime, speed);
        return (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: b.size,
              height: b.size,
              background: String(settings.color),
              opacity: b.opacity,
              transform: "translate(-50%, -50%)",
              filter: "blur(4px)",
            }}
          />
        );
      })}
    </div>
  );
}

export const bokehTemplate: MotionTemplate = {
  id: "bokeh-background",
  name: "Bokeh",
  category: "backgrounds",
  description: "Soft out-of-focus circles of light drift gently around the frame, looping — a dreamy photo-blur backdrop.",
  tags: ["bokeh", "background", "loop", "blur", "lights"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "color", label: "Bokeh color", type: "color", group: "Style", default: "#FFE066" },
    { key: "count", label: "Circle count", type: "slider", group: "Style", default: 14, min: 6, max: 30, step: 2 },
    { key: "speed", label: "Drift speed", type: "slider", group: "Animation", default: 0.4, min: 0.1, max: 1.5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.4;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: BokehComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const speed = Number(settings.speed);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.filter = "blur(4px)";
    ctx.fillStyle = String(settings.color);
    for (let i = 0; i < count; i++) {
      const b = bokehFrame(i, t, speed);
      ctx.globalAlpha = b.opacity;
      ctx.beginPath();
      ctx.arc((b.x / 100) * size.width, (b.y / 100) * size.height, b.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
