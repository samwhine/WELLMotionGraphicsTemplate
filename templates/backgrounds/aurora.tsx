import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function ribbonPath(index: number, seconds: number, speed: number, width: number, height: number) {
  const phase = seconds * speed + index * 1.3;
  const points: string[] = [];
  for (let x = 0; x <= 100; x += 10) {
    const y = 30 + index * 15 + Math.sin(x / 20 + phase) * 12;
    points.push(`${(x / 100) * width},${(y / 100) * height}`);
  }
  return points;
}

function AuroraComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const colors = [String(settings.colorA), String(settings.colorB), String(settings.colorC)];

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ filter: "blur(8px)" }}>
        {colors.map((c, i) => {
          const pts = ribbonPath(i, currentTime, speed, 100, 100);
          return (
            <polyline key={i} points={pts.join(" ")} fill="none" stroke={c} strokeWidth={12} strokeLinecap="round" opacity={0.5} />
          );
        })}
      </svg>
    </div>
  );
}

export const auroraTemplate: MotionTemplate = {
  id: "aurora-background",
  name: "Aurora",
  category: "backgrounds",
  description: "Soft translucent ribbons of color drift and wave like northern lights — a dreamy ambient backdrop.",
  tags: ["aurora", "background", "loop", "ambient", "ribbons"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#05060A" },
    { key: "colorA", label: "Color A", type: "color", group: "Style", default: "#5BE07A" },
    { key: "colorB", label: "Color B", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "colorC", label: "Color C", type: "color", group: "Style", default: "#B85BFF" },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 0.5, min: 0.1, max: 1.5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.5;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: AuroraComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const colors = [String(settings.colorA), String(settings.colorB), String(settings.colorC)];
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.filter = "blur(8px)";
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    colors.forEach((c, i) => {
      const pts = ribbonPath(i, t, speed, size.width, size.height);
      ctx.strokeStyle = c;
      ctx.beginPath();
      pts.forEach((p, j) => {
        const [x, y] = p.split(",").map(Number);
        if (j === 0) ctx.moveTo(x!, y!);
        else ctx.lineTo(x!, y!);
      });
      ctx.stroke();
    });
    ctx.restore();
  },
};
