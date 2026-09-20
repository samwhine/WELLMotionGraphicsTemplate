import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

// Classic 4x4 Bayer matrix for ordered dithering.
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function DitherComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const pixelSize = Number(settings.pixelSize);
  const speed = Number(settings.speed);
  const threshold = 0.5 + Math.sin(currentTime * speed) * 0.15;
  const cols = 40;
  const rows = 60;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {Array.from({ length: rows }, (_, ry) =>
          Array.from({ length: cols }, (_, rx) => {
            const gradient = ry / rows;
            const bayerVal = BAYER[ry % 4]![rx % 4]! / 16;
            const on = gradient + bayerVal * 0.3 > threshold;
            if (!on) return null;
            return <rect key={`${rx}-${ry}`} x={rx} y={ry} width={1} height={1} fill={String(settings.color)} />;
          })
        )}
      </svg>
    </div>
  );
}

export const ditherTemplate: MotionTemplate = {
  id: "dither-effect",
  name: "Dither",
  category: "effects",
  description: "An ordered-dither noise pattern sweeps subtly across the frame — a retro, low-fi digital texture.",
  tags: ["dither", "retro", "effect", "pixel", "loop"],
  style: ["Retro", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "color", label: "Dot color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "pixelSize", label: "Pixel size", type: "slider", group: "Style", default: 6, min: 2, max: 16, step: 1 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 1, min: 0.2, max: 3, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 1;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: DitherComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const threshold = 0.5 + Math.sin(t * speed) * 0.15;
    const cellSize = Number(settings.pixelSize);
    const cols = Math.ceil(size.width / cellSize);
    const rows = Math.ceil(size.height / cellSize);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.color);
    for (let ry = 0; ry < rows; ry++) {
      for (let rx = 0; rx < cols; rx++) {
        const gradient = ry / rows;
        const bayerVal = BAYER[ry % 4]![rx % 4]! / 16;
        const on = gradient + bayerVal * 0.3 > threshold;
        if (on) ctx.fillRect(rx * cellSize, ry * cellSize, cellSize, cellSize);
      }
    }
    ctx.restore();
  },
};
