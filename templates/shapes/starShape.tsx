import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function starPoints(spikes: number, outerR: number, innerR: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    pts.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }
  return pts;
}

function StarShapeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const size = Number(settings.size);
  const rotation = currentTime * speed * 30;
  const pulse = 1 + Math.sin(currentTime * speed) * 0.06;
  const pts = starPoints(Number(settings.spikes), 48, 22);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="-50 -50 100 100" style={{ transform: `rotate(${rotation}deg) scale(${pulse})` }}>
        <polygon points={pts.map((p) => p.join(",")).join(" ")} fill={String(settings.color)} />
      </svg>
    </div>
  );
}

export const starShapeTemplate: MotionTemplate = {
  id: "star-shape",
  name: "Star Shape",
  category: "shapes",
  description: "A pointed star gently rotates and pulses — a decorative accent shape for backgrounds or badges.",
  tags: ["star", "shape", "geometric", "loop", "decorative"],
  style: ["Playful", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "spikes", label: "Points", type: "slider", group: "Style", default: 5, min: 4, max: 10, step: 1 },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 200, min: 80, max: 440, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FFD65B" },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 0.5, min: 0.1, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.5;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: StarShapeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const s = Number(settings.size) / 100;
    const rotation = ((t * speed * 30) % 360) * (Math.PI / 180);
    const pulse = 1 + Math.sin(t * speed) * 0.06;
    const pts = starPoints(Number(settings.spikes), 48, 22);
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate(rotation);
    ctx.scale(s * pulse, s * pulse);
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};
