import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

const CHARS = "アイウエオカキクケコ0123456789";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function charAt(col: number, row: number, seconds: number, speed: number) {
  const seed = col * 13.7 + row * 3.1;
  const cycle = Math.floor(seconds * speed * 4 + seed * 5);
  const n = seededRandom(seed + cycle) * CHARS.length;
  return CHARS[Math.floor(n)] ?? CHARS[0]!;
}

function columnHeadRow(col: number, seconds: number, speed: number, rows: number) {
  const seed = col * 4.2;
  const period = 1.5 + seededRandom(seed) * 2;
  const progress = ((seconds * speed) / period + seededRandom(seed + 1)) % 1;
  return progress * (rows + 10) - 5;
}

function DigitalRainComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const cols = Number(settings.columns);
  const rows = Number(settings.rows);
  const speed = Number(settings.speed);

  const cells: { col: number; row: number; opacity: number; isHead: boolean }[] = [];
  for (let col = 0; col < cols; col++) {
    const head = columnHeadRow(col, currentTime, speed, rows);
    for (let row = 0; row < rows; row++) {
      const dist = head - row;
      if (dist < 0 || dist > 14) continue;
      cells.push({ col, row, opacity: 1 - dist / 14, isHead: dist < 1 });
    }
  }

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: "#000000" }}>
      <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
        {cells.map((c, i) => (
          <div
            key={i}
            style={{
              gridColumn: c.col + 1,
              gridRow: c.row + 1,
              color: c.isHead ? "#DFFFE0" : String(settings.color),
              opacity: c.opacity,
              fontFamily: "var(--font-mono)",
              fontSize: 14,
              textAlign: "center",
            }}
          >
            {charAt(c.col, c.row, currentTime, speed)}
          </div>
        ))}
      </div>
    </div>
  );
}

export const digitalRainTemplate: MotionTemplate = {
  id: "digital-rain",
  name: "Digital Rain",
  category: "backgrounds",
  description: "Columns of glowing green characters fall continuously, Matrix-style — a digital, code-like backdrop.",
  tags: ["matrix", "digital rain", "background", "loop", "code"],
  style: ["Digital", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Character color", type: "color", group: "Style", default: "#2ECC71" },
    { key: "columns", label: "Columns", type: "slider", group: "Style", default: 24, min: 10, max: 50, step: 2 },
    { key: "rows", label: "Rows", type: "slider", group: "Style", default: 30, min: 12, max: 50, step: 2 },
    { key: "speed", label: "Fall speed", type: "slider", group: "Animation", default: 1, min: 0.3, max: 3, step: 0.1 },
  ],
  render: () => ({ clips: [], totalDuration: 4 }),
  Component: DigitalRainComponent,
  drawFrame: (ctx, settings, t, size) => {
    const cols = Number(settings.columns);
    const rows = Number(settings.rows);
    const speed = Number(settings.speed);
    const cellW = size.width / cols;
    const cellH = size.height / rows;
    ctx.save();
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `${Math.min(cellW, cellH) * 0.9}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let col = 0; col < cols; col++) {
      const head = columnHeadRow(col, t, speed, rows);
      for (let row = 0; row < rows; row++) {
        const dist = head - row;
        if (dist < 0 || dist > 14) continue;
        const opacity = 1 - dist / 14;
        ctx.globalAlpha = opacity;
        ctx.fillStyle = dist < 1 ? "#DFFFE0" : String(settings.color);
        ctx.fillText(charAt(col, row, t, speed), (col + 0.5) * cellW, (row + 0.5) * cellH);
      }
    }
    ctx.restore();
  },
};
