import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function starAt(index: number, seconds: number, duration: number, speed: number) {
  const seed = index * 5.31;
  const xPct = seededRandom(seed) * 100;
  const baseY = seededRandom(seed + 1) * 100;
  const drift = ((seconds * speed) / duration) % 1;
  const yPct = (baseY + drift * 100) % 100;
  const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(seconds * (1 + seededRandom(seed + 2) * 2) + seed));
  const sizePx = 0.6 + seededRandom(seed + 3) * 1.8;
  return { xPct, yPct, twinkle, sizePx };
}

function StarfieldComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.count);
  const duration = Number(settings.duration);
  const speed = Number(settings.speed);
  const stars = Array.from({ length: count }, (_, i) => starAt(i, currentTime, duration, speed));

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {stars.map((s, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.xPct}%`, top: `${s.yPct}%`, width: s.sizePx, height: s.sizePx, opacity: s.twinkle }}
        />
      ))}
    </div>
  );
}

export const starfieldTemplate: MotionTemplate = {
  id: "starfield",
  name: "Starfield",
  category: "backgrounds",
  description: "Tiny twinkling stars drift slowly downward, looping seamlessly — a quiet space backdrop.",
  tags: ["starfield", "space", "background", "loop", "stars"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#05060A" },
    { key: "count", label: "Star count", type: "slider", group: "Style", default: 60, min: 20, max: 150, step: 10 },
    { key: "speed", label: "Drift speed", type: "slider", group: "Animation", default: 1, min: 0.2, max: 3, step: 0.1 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 8, min: 3, max: 20, step: 1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 8;
    return { clips: [], totalDuration: duration };
  },
  Component: StarfieldComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const duration = Number(settings.duration);
    const speed = Number(settings.speed);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = "#FFFFFF";
    for (let i = 0; i < count; i++) {
      const s = starAt(i, t, duration, speed);
      ctx.globalAlpha = s.twinkle;
      ctx.beginPath();
      ctx.arc((s.xPct / 100) * size.width, (s.yPct / 100) * size.height, s.sizePx / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
