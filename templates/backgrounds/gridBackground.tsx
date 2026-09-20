import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function GridBackgroundComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const cellSize = Number(settings.cellSize);
  const duration = Number(settings.duration);
  const offset = ((currentTime / duration) % 1) * cellSize;

  return (
    <div className="h-full w-full" style={{ background: String(settings.backgroundColor) }}>
      <div
        className="h-full w-full"
        style={{
          backgroundImage: `linear-gradient(${String(settings.lineColor)} 1px, transparent 1px), linear-gradient(90deg, ${String(
            settings.lineColor
          )} 1px, transparent 1px)`,
          backgroundSize: `${cellSize}px ${cellSize}px`,
          backgroundPosition: `${offset}px ${offset}px`,
        }}
      />
    </div>
  );
}

export const gridBackgroundTemplate: MotionTemplate = {
  id: "grid-background",
  name: "Grid Background",
  category: "backgrounds",
  description: "A fine grid pattern drifts diagonally on a seamless loop — a clean, technical backdrop.",
  tags: ["grid", "background", "loop", "technical", "minimal"],
  style: ["Minimal", "Digital", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "lineColor", label: "Line color", type: "color", group: "Style", default: "rgba(255,255,255,0.12)" },
    { key: "cellSize", label: "Cell size", type: "slider", group: "Style", default: 48, min: 16, max: 120, step: 4 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 3, min: 1, max: 10, step: 0.5 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 3;
    return { clips: [], totalDuration: duration };
  },
  Component: GridBackgroundComponent,
  drawFrame: (ctx, settings, t, size) => {
    const cellSize = Number(settings.cellSize);
    const duration = Number(settings.duration);
    const offset = ((t / duration) % 1) * cellSize;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    for (let x = -cellSize + offset; x < size.width; x += cellSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size.height);
      ctx.stroke();
    }
    for (let y = -cellSize + offset; y < size.height; y += cellSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size.width, y);
      ctx.stroke();
    }
    ctx.restore();
  },
};
