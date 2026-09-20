import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function polygonPoints(sides: number, radius: number) {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
    pts.push(`${50 + Math.cos(angle) * radius},${50 + Math.sin(angle) * radius}`);
  }
  return pts.join(" ");
}

function PolygonComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const sides = Number(settings.sides);
  const size = Number(settings.size);
  const rotation = currentTime * speed * 40;
  const pulse = 1 + Math.sin(currentTime * speed) * 0.08;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: `rotate(${rotation}deg) scale(${pulse})` }}>
        <polygon points={polygonPoints(sides, 42)} fill={String(settings.color)} />
      </svg>
    </div>
  );
}

export const polygonTemplate: MotionTemplate = {
  id: "polygon-shape",
  name: "Polygon",
  category: "shapes",
  description: "A regular polygon slowly rotates and pulses — a clean geometric accent shape for backgrounds or badges.",
  tags: ["polygon", "shape", "geometric", "loop", "rotate"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "sides", label: "Sides", type: "slider", group: "Style", default: 6, min: 3, max: 10, step: 1 },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 220, min: 80, max: 500, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 0.6, min: 0.1, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.6;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: PolygonComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const sides = Number(settings.sides);
    const s = Number(settings.size);
    const rotation = ((t * speed * 40) % 360) * (Math.PI / 180);
    const pulse = 1 + Math.sin(t * speed) * 0.08;
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate(rotation);
    ctx.scale((pulse * s) / 100, (pulse * s) / 100);
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * 42;
      const y = Math.sin(angle) * 42;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};
