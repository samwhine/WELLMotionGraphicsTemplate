import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function blobPosition(index: number, seconds: number, speed: number) {
  const seed = index * 2.7;
  const angle = seconds * speed + seed;
  const x = 50 + Math.sin(angle) * 30;
  const y = 50 + Math.cos(angle * 0.8) * 30;
  return { x, y };
}

function MeshGradientComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const colors = [String(settings.colorA), String(settings.colorB), String(settings.colorC)];
  const blobs = colors.map((c, i) => ({ ...blobPosition(i, currentTime, speed), color: c }));

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.baseColor) }}>
      {blobs.map((b, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            left: `${b.x}%`,
            top: `${b.y}%`,
            width: "70%",
            height: "70%",
            transform: "translate(-50%, -50%)",
            background: b.color,
            borderRadius: "50%",
            filter: "blur(60px)",
            opacity: 0.6,
          }}
        />
      ))}
    </div>
  );
}

export const meshGradientTemplate: MotionTemplate = {
  id: "mesh-gradient",
  name: "Mesh Gradient",
  category: "backgrounds",
  description: "Soft blurred color blobs drift and blend into each other on a seamless loop — an organic gradient wash.",
  tags: ["mesh", "gradient", "background", "loop", "color"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "baseColor", label: "Base color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "colorA", label: "Color A", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "colorB", label: "Color B", type: "color", group: "Style", default: "#FF5B7A" },
    { key: "colorC", label: "Color C", type: "color", group: "Style", default: "#5BE07A" },
    { key: "speed", label: "Drift speed", type: "slider", group: "Animation", default: 0.4, min: 0.1, max: 1.5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.4;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: MeshGradientComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const colors = [String(settings.colorA), String(settings.colorB), String(settings.colorC)];
    ctx.save();
    ctx.fillStyle = String(settings.baseColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = 0.6;
    ctx.filter = "blur(60px)";
    colors.forEach((c, i) => {
      const { x, y } = blobPosition(i, t, speed);
      const cx = (x / 100) * size.width;
      const cy = (y / 100) * size.height;
      const r = (Math.min(size.width, size.height) * 0.7) / 2;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  },
};
