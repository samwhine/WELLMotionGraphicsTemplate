import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function plasmaValue(x: number, y: number, t: number) {
  const v =
    Math.sin(x * 0.05 + t) +
    Math.sin(y * 0.05 + t * 1.3) +
    Math.sin((x + y) * 0.04 + t * 0.7) +
    Math.sin(Math.sqrt(x * x + y * y) * 0.04 + t * 1.1);
  return (v + 4) / 8; // normalize 0..1
}

function PlasmaComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const cellSize = 24;
  const cols = 20;
  const rows = 30;
  const t = currentTime * speed;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <svg viewBox={`0 0 ${cols * cellSize} ${rows * cellSize}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {Array.from({ length: rows }, (_, ry) =>
          Array.from({ length: cols }, (_, rx) => {
            const v = plasmaValue(rx * cellSize, ry * cellSize, t);
            const hue = v * 360;
            return (
              <rect
                key={`${rx}-${ry}`}
                x={rx * cellSize}
                y={ry * cellSize}
                width={cellSize + 1}
                height={cellSize + 1}
                fill={`hsl(${hue}, ${Number(settings.saturation)}%, ${Number(settings.lightness)}%)`}
              />
            );
          })
        )}
      </svg>
    </div>
  );
}

export const plasmaTemplate: MotionTemplate = {
  id: "plasma-background",
  name: "Plasma",
  category: "backgrounds",
  description: "A flowing, organic color field shifts continuously like classic demoscene plasma — vivid and hypnotic.",
  tags: ["plasma", "background", "loop", "color", "psychedelic"],
  style: ["Digital", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "saturation", label: "Saturation %", type: "slider", group: "Style", default: 70, min: 20, max: 100, step: 5 },
    { key: "lightness", label: "Lightness %", type: "slider", group: "Style", default: 55, min: 20, max: 80, step: 5 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 0.6, min: 0.1, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.6;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: PlasmaComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const cellSize = 16;
    const cols = Math.ceil(size.width / cellSize);
    const rows = Math.ceil(size.height / cellSize);
    const time = t * speed;
    const sat = Number(settings.saturation);
    const light = Number(settings.lightness);
    ctx.save();
    for (let ry = 0; ry < rows; ry++) {
      for (let rx = 0; rx < cols; rx++) {
        const v = plasmaValue(rx * cellSize, ry * cellSize, time);
        ctx.fillStyle = `hsl(${v * 360}, ${sat}%, ${light}%)`;
        ctx.fillRect(rx * cellSize, ry * cellSize, cellSize + 1, cellSize + 1);
      }
    }
    ctx.restore();
  },
};
