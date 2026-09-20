import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const COLORS = ["#FF5B7A", "#5B8CFF", "#FFD65B", "#5BE07A", "#B85BFF"];

function pieceFrame(index: number, seconds: number, duration: number) {
  const seed = index * 5.3;
  const xBase = seededRandom(seed) * 100;
  const speedFactor = 0.6 + seededRandom(seed + 1) * 0.8;
  const progress = ((seconds / duration) * speedFactor + seededRandom(seed + 2)) % 1;
  const x = xBase + Math.sin(progress * Math.PI * 4 + seed) * 6;
  const y = progress * 110 - 5;
  const rotation = seconds * (60 + seededRandom(seed + 3) * 200);
  const color = COLORS[Math.floor(seededRandom(seed + 4) * COLORS.length)] ?? COLORS[0]!;
  const size = 6 + seededRandom(seed + 5) * 8;
  return { x, y, rotation, color, size };
}

function ConfettiComponent({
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
        const p = pieceFrame(i, currentTime, duration);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size * 0.6,
              background: p.color,
              transform: `rotate(${p.rotation}deg)`,
            }}
          />
        );
      })}
    </div>
  );
}

export const confettiTemplate: MotionTemplate = {
  id: "confetti-background",
  name: "Confetti",
  category: "backgrounds",
  description: "Colorful confetti pieces tumble down continuously, looping — for celebrations and announcements.",
  tags: ["confetti", "background", "loop", "celebration", "party"],
  style: ["Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "count", label: "Piece count", type: "slider", group: "Style", default: 40, min: 15, max: 100, step: 5 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 4, min: 2, max: 8, step: 0.5 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 4;
    return { clips: [], totalDuration: duration };
  },
  Component: ConfettiComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const duration = Number(settings.duration);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    for (let i = 0; i < count; i++) {
      const p = pieceFrame(i, t, duration);
      const cx = (p.x / 100) * size.width;
      const cy = (p.y / 100) * size.height;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, (-p.size * 0.6) / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    ctx.restore();
  },
};
