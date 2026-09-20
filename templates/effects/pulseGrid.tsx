import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function dotScale(col: number, row: number, cols: number, rows: number, seconds: number, speed: number) {
  const dist = Math.hypot(col - cols / 2, row - rows / 2);
  const wave = Math.sin(dist * 0.6 - seconds * speed);
  return 0.4 + Math.max(0, wave) * 0.8;
}

function PulseGridComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const cols = Number(settings.cols);
  const rows = Number(settings.rows);
  const speed = Number(settings.speed);
  const dotSize = Number(settings.dotSize);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        className="absolute inset-0 grid place-items-center"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}
      >
        {Array.from({ length: cols * rows }, (_, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const scale = dotScale(col, row, cols, rows, currentTime, speed);
          return (
            <div
              key={i}
              style={{ width: dotSize, height: dotSize, borderRadius: "50%", background: String(settings.color), transform: `scale(${scale})` }}
            />
          );
        })}
      </div>
    </div>
  );
}

export const pulseGridTemplate: MotionTemplate = {
  id: "pulse-grid",
  name: "Pulse Grid",
  category: "effects",
  description: "A grid of dots pulses outward in a radiating wave from the center, looping — a hypnotic digital texture.",
  tags: ["pulse", "grid", "effect", "loop", "wave", "digital"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "color", label: "Dot color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "cols", label: "Columns", type: "slider", group: "Style", default: 12, min: 6, max: 24, step: 1 },
    { key: "rows", label: "Rows", type: "slider", group: "Style", default: 18, min: 8, max: 30, step: 1 },
    { key: "dotSize", label: "Dot size", type: "slider", group: "Style", default: 6, min: 2, max: 14, step: 1 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 2, min: 0.5, max: 5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 2;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: PulseGridComponent,
  drawFrame: (ctx, settings, t, size) => {
    const cols = Number(settings.cols);
    const rows = Number(settings.rows);
    const speed = Number(settings.speed);
    const dotSize = Number(settings.dotSize);
    const cellW = size.width / cols;
    const cellH = size.height / rows;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.color);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const scale = dotScale(col, row, cols, rows, t, speed);
        const cx = (col + 0.5) * cellW;
        const cy = (row + 0.5) * cellH;
        ctx.beginPath();
        ctx.arc(cx, cy, (dotSize / 2) * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  },
};
