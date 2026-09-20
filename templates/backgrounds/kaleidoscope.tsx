import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function KaleidoscopeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const segments = Number(settings.segments);
  const speed = Number(settings.speed);
  const rotation = currentTime * speed * 20;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div className="absolute left-1/2 top-1/2" style={{ width: "150%", height: "150%", transform: `translate(-50%, -50%) rotate(${rotation}deg)` }}>
        {Array.from({ length: segments }, (_, i) => (
          <div
            key={i}
            className="absolute left-1/2 top-1/2 origin-top-left"
            style={{
              width: "50%",
              height: 2,
              background: `linear-gradient(90deg, ${String(settings.colorA)}, ${String(settings.colorB)})`,
              transform: `rotate(${(i / segments) * 360}deg)`,
              opacity: 0.6,
            }}
          />
        ))}
        {Array.from({ length: segments }, (_, i) => (
          <div
            key={`d${i}`}
            className="absolute left-1/2 top-1/2 rounded-full"
            style={{
              width: 16,
              height: 16,
              background: String(settings.colorA),
              transform: `rotate(${(i / segments) * 360}deg) translateX(30%)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export const kaleidoscopeTemplate: MotionTemplate = {
  id: "kaleidoscope",
  name: "Kaleidoscope",
  category: "backgrounds",
  description: "A mirrored radial pattern of lines and dots slowly rotates — a hypnotic, symmetric backdrop.",
  tags: ["kaleidoscope", "background", "loop", "geometric", "symmetric"],
  style: ["Digital", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "colorA", label: "Color A", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "colorB", label: "Color B", type: "color", group: "Style", default: "#FF5B7A" },
    { key: "segments", label: "Segments", type: "slider", group: "Style", default: 8, min: 4, max: 16, step: 1 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 0.5, min: 0.1, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.5;
    return { clips: [], totalDuration: 18 / speed };
  },
  Component: KaleidoscopeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const segments = Number(settings.segments);
    const speed = Number(settings.speed);
    const rotation = ((t * speed * 20) % 360) * (Math.PI / 180);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const r = Math.max(size.width, size.height) * 0.75;

    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      const gradient = ctx.createLinearGradient(0, 0, r, 0);
      gradient.addColorStop(0, String(settings.colorA));
      gradient.addColorStop(1, String(settings.colorB));
      ctx.strokeStyle = gradient;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = String(settings.colorA);
      ctx.beginPath();
      ctx.arc(r * 0.3, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },
};
