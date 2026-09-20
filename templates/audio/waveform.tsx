import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function barHeight(index: number, seconds: number, duration: number) {
  const baseHeight = 0.3 + seededRandom(index * 3.7) * 0.7; // fixed per-bar shape, like a real waveform
  const pulse = 0.85 + 0.15 * Math.sin((seconds / duration) * Math.PI * 2 + index * 0.4);
  return baseHeight * pulse;
}

function WaveformComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const barCount = Number(settings.barCount);
  const duration = Number(settings.duration);
  const bars = Array.from({ length: barCount }, (_, i) => barHeight(i, currentTime, duration));

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div className="flex h-[35%] w-full items-center gap-[2px]">
        {bars.map((h, i) => (
          <div
            key={i}
            style={{ width: `${100 / (barCount * 1.4)}%`, height: `${h * 100}%`, background: String(settings.color), borderRadius: 999 }}
          />
        ))}
      </div>
    </div>
  );
}

export const waveformTemplate: MotionTemplate = {
  id: "waveform",
  name: "Waveform",
  category: "audio",
  description: "A fixed-shape waveform bar pattern gently pulses in a loop — for podcast and music overlays.",
  tags: ["waveform", "audio", "visualizer", "podcast", "loop"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "barCount", label: "Bar count", type: "slider", group: "Style", default: 40, min: 16, max: 80, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Loop length", type: "slider", group: "Animation", default: 2, min: 0.8, max: 4, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 2;
    return { clips: [], totalDuration: duration };
  },
  Component: WaveformComponent,
  drawFrame: (ctx, settings, t, size) => {
    const barCount = Number(settings.barCount);
    const duration = Number(settings.duration);
    const gap = 2;
    const areaWidth = size.width * 0.8;
    const barWidth = areaWidth / (barCount * 1.4);
    const totalWidth = barCount * barWidth + (barCount - 1) * gap;
    const startX = (size.width - totalWidth) / 2;
    const cy = size.height / 2;
    const maxH = size.height * 0.35;

    ctx.save();
    ctx.fillStyle = String(settings.color);
    for (let i = 0; i < barCount; i++) {
      const h = barHeight(i, t, duration) * maxH;
      const x = startX + i * (barWidth + gap);
      const y = cy - h / 2;
      const r = Math.min(barWidth / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + barWidth, y, x + barWidth, y + h, r);
      ctx.arcTo(x + barWidth, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + barWidth, y, r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },
};
