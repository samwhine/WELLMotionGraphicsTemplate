import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function shapeFrame(index: number, seconds: number, speed: number) {
  const seed = index * 6.1;
  const x = seededRandom(seed) * 100;
  const y = seededRandom(seed + 1) * 100;
  const size = 20 + seededRandom(seed + 2) * 40;
  const rotation = seconds * speed * (20 + seededRandom(seed + 3) * 40) + seed * 30;
  const kind = Math.floor(seededRandom(seed + 4) * 3);
  return { x, y, size, rotation, kind };
}

function ShapeSvg({ kind, size, color }: { kind: number; size: number; color: string }) {
  if (kind === 0) return <rect x={-size / 2} y={-size / 2} width={size} height={size} fill="none" stroke={color} strokeWidth={2} />;
  if (kind === 1) return <circle cx={0} cy={0} r={size / 2} fill="none" stroke={color} strokeWidth={2} />;
  return <polygon points={`0,${-size / 2} ${size / 2},${size / 2} ${-size / 2},${size / 2}`} fill="none" stroke={color} strokeWidth={2} />;
}

function GeometricComponent({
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
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({ length: count }, (_, i) => {
          const s = shapeFrame(i, currentTime, speed);
          return (
            <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.rotation}) scale(0.08)`} opacity={0.5}>
              <ShapeSvg kind={s.kind} size={s.size} color={String(settings.color)} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export const geometricTemplate: MotionTemplate = {
  id: "geometric-background",
  name: "Geometric",
  category: "backgrounds",
  description: "A scattered field of rotating outlined shapes drifts slowly — a clean, modern geometric backdrop.",
  tags: ["geometric", "background", "loop", "shapes", "modern"],
  style: ["Minimal", "Digital", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "color", label: "Shape color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "count", label: "Shape count", type: "slider", group: "Style", default: 12, min: 4, max: 30, step: 2 },
    { key: "speed", label: "Rotation speed", type: "slider", group: "Animation", default: 0.3, min: 0.05, max: 1, step: 0.05 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.3;
    return { clips: [], totalDuration: 12 / speed };
  },
  Component: GeometricComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const speed = Number(settings.speed);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < count; i++) {
      const s = shapeFrame(i, t, speed);
      const cx = (s.x / 100) * size.width;
      const cy = (s.y / 100) * size.height;
      const sz = s.size * (size.width / 1000);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((s.rotation * Math.PI) / 180);
      ctx.beginPath();
      if (s.kind === 0) {
        ctx.rect(-sz / 2, -sz / 2, sz, sz);
      } else if (s.kind === 1) {
        ctx.arc(0, 0, sz / 2, 0, Math.PI * 2);
      } else {
        ctx.moveTo(0, -sz / 2);
        ctx.lineTo(sz / 2, sz / 2);
        ctx.lineTo(-sz / 2, sz / 2);
        ctx.closePath();
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  },
};
