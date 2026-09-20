import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function dropFrame(index: number, seconds: number, duration: number) {
  const seed = index * 3.7;
  const x = seededRandom(seed) * 100;
  const speedFactor = 0.7 + seededRandom(seed + 1) * 0.8;
  const progress = ((seconds / duration) * speedFactor + seededRandom(seed + 2)) % 1;
  const y = progress * 120 - 10;
  const length = 15 + seededRandom(seed + 3) * 20;
  const opacity = 0.3 + seededRandom(seed + 4) * 0.4;
  return { x, y, length, opacity };
}

function RainComponent({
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
        const d = dropFrame(i, currentTime, duration);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${d.x}%`,
              top: `${d.y}%`,
              width: 1.5,
              height: d.length,
              background: String(settings.color),
              opacity: d.opacity,
              transform: "rotate(8deg)",
            }}
          />
        );
      })}
    </div>
  );
}

export const rainTemplate: MotionTemplate = {
  id: "rain-background",
  name: "Rain",
  category: "backgrounds",
  description: "Slanted rain streaks fall continuously across the frame, looping — a moody, atmospheric weather backdrop.",
  tags: ["rain", "background", "loop", "weather", "atmospheric"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#14161C" },
    { key: "color", label: "Rain color", type: "color", group: "Style", default: "#8FA8D6" },
    { key: "count", label: "Drop count", type: "slider", group: "Style", default: 60, min: 20, max: 150, step: 10 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 1, min: 0.4, max: 2.5, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 1;
    return { clips: [], totalDuration: duration };
  },
  Component: RainComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const duration = Number(settings.duration);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < count; i++) {
      const d = dropFrame(i, t, duration);
      const x = (d.x / 100) * size.width;
      const y = (d.y / 100) * size.height;
      ctx.globalAlpha = d.opacity;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin((8 * Math.PI) / 180) * d.length, y + Math.cos((8 * Math.PI) / 180) * d.length);
      ctx.stroke();
    }
    ctx.restore();
  },
};
