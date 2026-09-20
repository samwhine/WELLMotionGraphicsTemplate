import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function dotScale(row: number, col: number, cols: number, seconds: number, stagger: number, duration: number) {
  const delayFor = (row + col) * stagger;
  const local = seconds - delayFor;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing("cubicOut")(t);
}

function DotsGridComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const rows = Number(settings.rows);
  const cols = Number(settings.cols);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const size = Number(settings.dotSize);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${size * 2}px)`, gap: size * 0.6 }}>
        {Array.from({ length: rows * cols }, (_, i) => {
          const row = Math.floor(i / cols);
          const col = i % cols;
          const scale = dotScale(row, col, cols, currentTime, stagger, duration);
          return (
            <div
              key={i}
              style={{
                width: size,
                height: size,
                borderRadius: "50%",
                background: String(settings.color),
                transform: `scale(${scale})`,
                justifySelf: "center",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export const dotsGridTemplate: MotionTemplate = {
  id: "dots-grid",
  name: "Dots Grid",
  category: "shapes",
  description: "A grid of dots pops in diagonally, wave by wave — a clean, geometric reveal pattern.",
  tags: ["dots", "grid", "shape", "stagger", "geometric"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "rows", label: "Rows", type: "slider", group: "Style", default: 5, min: 2, max: 10, step: 1 },
    { key: "cols", label: "Columns", type: "slider", group: "Style", default: 5, min: 2, max: 10, step: 1 },
    { key: "dotSize", label: "Dot size", type: "slider", group: "Style", default: 14, min: 4, max: 32, step: 1 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.05, min: 0.01, max: 0.15, step: 0.01 },
    { key: "duration", label: "Duration per dot", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 0.6, step: 0.05 },
  ],
  render: (settings) => {
    const rows = Number(settings.rows);
    const cols = Number(settings.cols);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: (rows + cols) * stagger + duration + 0.3 };
  },
  Component: DotsGridComponent,
  drawFrame: (ctx, settings, t, size) => {
    const rows = Number(settings.rows);
    const cols = Number(settings.cols);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const dotSize = Number(settings.dotSize);
    const gap = dotSize * 0.6;
    const cellW = dotSize * 2 + gap;
    const totalW = cols * dotSize * 2 + (cols - 1) * gap;
    const totalH = rows * dotSize * 2 + (rows - 1) * gap;
    const startX = size.width / 2 - totalW / 2 + dotSize;
    const startY = size.height / 2 - totalH / 2 + dotSize;

    ctx.save();
    ctx.fillStyle = String(settings.color);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const scale = dotScale(row, col, cols, t, stagger, duration);
        if (scale <= 0.01) continue;
        const cx = startX + col * cellW;
        const cy = startY + row * cellW;
        ctx.beginPath();
        ctx.arc(cx, cy, (dotSize / 2) * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  },
};
