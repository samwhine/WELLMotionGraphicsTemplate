import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function jitterOffset(seconds: number) {
  const frame = Math.floor(seconds * 24);
  const x = (seededRandom(frame * 3.1) - 0.5) * 4;
  const y = (seededRandom(frame * 5.7) - 0.5) * 4;
  return { x, y };
}

function OldFilmComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const jitter = jitterOffset(currentTime);
  const frame = Math.floor(currentTime * 24);
  const scratchX = seededRandom(Math.floor(currentTime * 3)) * 100;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${jitter.x}px, ${jitter.y}px)`,
          fontSize: Number(settings.fontSize),
          fontWeight: 700,
          color: String(settings.textColor),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          filter: "sepia(0.3) contrast(1.1)",
        }}
      >
        {String(settings.text)}
      </div>
      <div className="pointer-events-none absolute inset-y-0" style={{ left: `${scratchX}%`, width: 1, background: "rgba(255,255,255,0.4)" }} />
      <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: 0.15 }}>
        <filter id="wt-old-film-grain">
          <feTurbulence type="fractalNoise" baseFrequency={0.8} numOctaves={2} seed={frame} />
        </filter>
        <rect width="100%" height="100%" filter="url(#wt-old-film-grain)" />
      </svg>
      <div className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 100px 30px rgba(0,0,0,0.6)" }} />
    </div>
  );
}

export const oldFilmTemplate: MotionTemplate = {
  id: "old-film",
  name: "Old Film",
  category: "effects",
  description: "Frame jitter, a wandering scratch, grain, and a vignette combine for a damaged vintage-film look.",
  tags: ["old film", "vintage", "effect", "scratches", "retro"],
  style: ["Retro", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "ARCHIVE FOOTAGE" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 40, min: 18, max: 100, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#E8DFC8" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#2A2418" },
  ],
  render: () => ({ clips: [], totalDuration: 2 }),
  Component: OldFilmComponent,
  drawFrame: (ctx, settings, t, size) => {
    const jitter = jitterOffset(t);
    const scratchX = (seededRandom(Math.floor(t * 3)) * size.width) | 0;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.save();
    ctx.translate(jitter.x, jitter.y);
    ctx.filter = "sepia(0.3) contrast(1.1)";
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);
    ctx.restore();

    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(scratchX, 0);
    ctx.lineTo(scratchX, size.height);
    ctx.stroke();

    const gradient = ctx.createRadialGradient(size.width / 2, size.height / 2, Math.min(size.width, size.height) * 0.3, size.width / 2, size.height / 2, Math.max(size.width, size.height) * 0.7);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.restore();
  },
};
