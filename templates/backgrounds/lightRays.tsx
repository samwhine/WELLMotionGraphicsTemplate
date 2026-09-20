import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function LightRaysComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const rayCount = Number(settings.rayCount);
  const rotation = currentTime * speed;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          width: "220%",
          height: "220%",
          transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
          background: `conic-gradient(from 0deg, ${Array.from({ length: rayCount }, (_, i) =>
            i % 2 === 0 ? `${String(settings.rayColor)} ${(i / rayCount) * 100}%` : `transparent ${(i / rayCount) * 100}%`
          ).join(", ")})`,
          opacity: Number(settings.intensity),
        }}
      />
    </div>
  );
}

export const lightRaysTemplate: MotionTemplate = {
  id: "light-rays",
  name: "Light Rays",
  category: "backgrounds",
  description: "Soft diagonal light beams rotate slowly around the center — a bright, cinematic ambient glow.",
  tags: ["light", "rays", "background", "loop", "cinematic"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "rayColor", label: "Ray color", type: "color", group: "Style", default: "rgba(255,230,150,0.5)" },
    { key: "rayCount", label: "Ray count", type: "slider", group: "Style", default: 12, min: 6, max: 24, step: 2 },
    { key: "intensity", label: "Intensity", type: "slider", group: "Style", default: 0.5, min: 0.1, max: 1, step: 0.05 },
    { key: "speed", label: "Rotation speed", type: "slider", group: "Animation", default: 6, min: 1, max: 20, step: 1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 6;
    return { clips: [], totalDuration: 360 / speed };
  },
  Component: LightRaysComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const rayCount = Number(settings.rayCount);
    const rotation = ((t * speed) % 360) * (Math.PI / 180);
    const intensity = Number(settings.intensity);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const r = Math.hypot(size.width, size.height);
    ctx.globalAlpha = intensity;
    ctx.fillStyle = String(settings.rayColor);
    for (let i = 0; i < rayCount; i += 2) {
      const a0 = rotation + (i / rayCount) * Math.PI * 2;
      const a1 = rotation + ((i + 1) / rayCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },
};
