import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function VinylSpinComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const rotation = currentTime * speed * 360;
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: `rotate(${rotation}deg)` }}>
        <circle cx={50} cy={50} r={48} fill="#111214" stroke="#2A2B30" strokeWidth={1} />
        <circle cx={50} cy={50} r={38} fill="none" stroke="#2A2B30" strokeWidth={1} />
        <circle cx={50} cy={50} r={28} fill="none" stroke="#2A2B30" strokeWidth={1} />
        <circle cx={50} cy={50} r={18} fill="none" stroke="#2A2B30" strokeWidth={1} />
        <circle cx={50} cy={50} r={14} fill={String(settings.labelColor)} />
        <circle cx={50} cy={50} r={2.5} fill="#0B0C0F" />
      </svg>
    </div>
  );
}

export const vinylSpinTemplate: MotionTemplate = {
  id: "vinyl-spin",
  name: "Vinyl Spin",
  category: "audio",
  description: "A vinyl record spins continuously at a steady rate — a classic music-player loop.",
  tags: ["vinyl", "record", "music", "audio", "loop", "spin"],
  style: ["Retro", "Minimal"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 200, min: 80, max: 400, step: 10 },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "speed", label: "Speed (rev/sec)", type: "slider", group: "Animation", default: 0.5, min: 0.1, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.5;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: VinylSpinComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const rotation = ((t * speed * 360) % 360) * (Math.PI / 180);
    const s = Number(settings.size);
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate(rotation);
    ctx.scale(s / 100, s / 100);
    ctx.fillStyle = "#111214";
    ctx.strokeStyle = "#2A2B30";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    [38, 28, 18].forEach((r) => {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.fillStyle = String(settings.labelColor);
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0B0C0F";
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
