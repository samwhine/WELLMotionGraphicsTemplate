import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function barHeight(index: number, seconds: number, count: number, duration: number) {
  const phase = (index / count) * Math.PI * 2;
  const harmonic = 1 + (index % 4);
  const angle = (seconds / duration) * Math.PI * 2 * harmonic + phase;
  return 0.3 + 0.7 * Math.abs(Math.sin(angle));
}

function SpectrumComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.barCount);
  const duration = Number(settings.duration);
  const size = Number(settings.size);
  const radius = size * 0.3;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {Array.from({ length: count }, (_, i) => {
          const h = barHeight(i, currentTime, count, duration) * size * 0.18;
          const angle = (i / count) * Math.PI * 2;
          const x1 = size / 2 + Math.cos(angle) * radius;
          const y1 = size / 2 + Math.sin(angle) * radius;
          const x2 = size / 2 + Math.cos(angle) * (radius + h);
          const y2 = size / 2 + Math.sin(angle) * (radius + h);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={String(settings.color)} strokeWidth={3} strokeLinecap="round" />;
        })}
      </svg>
    </div>
  );
}

export const spectrumTemplate: MotionTemplate = {
  id: "spectrum",
  name: "Spectrum",
  category: "audio",
  description: "A circular ring of bars pulses outward like a radial frequency spectrum, looping continuously.",
  tags: ["spectrum", "audio", "visualizer", "circular", "loop"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "barCount", label: "Bar count", type: "slider", group: "Style", default: 32, min: 12, max: 64, step: 2 },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 260, min: 100, max: 500, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Loop length", type: "slider", group: "Animation", default: 1.5, min: 0.6, max: 3, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 1.5;
    return { clips: [], totalDuration: duration };
  },
  Component: SpectrumComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.barCount);
    const duration = Number(settings.duration);
    const s = Number(settings.size);
    const radius = s * 0.3;
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const h = barHeight(i, t, count, duration) * s * 0.18;
      const angle = (i / count) * Math.PI * 2;
      const x1 = cx + Math.cos(angle) * radius;
      const y1 = cy + Math.sin(angle) * radius;
      const x2 = cx + Math.cos(angle) * (radius + h);
      const y2 = cy + Math.sin(angle) * (radius + h);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  },
};
