import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function barHeight(index: number, seconds: number, count: number, duration: number) {
  const phase = (index / count) * Math.PI * 2;
  const harmonic = 1 + (index % 5);
  const angle = (seconds / duration) * Math.PI * 2 * harmonic + phase;
  return 0.25 + 0.75 * Math.abs(Math.sin(angle));
}

function CircularVisualizerComponent({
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
  const innerR = size * 0.22;
  const maxH = size * 0.2;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={innerR * 0.85} fill={String(settings.centerColor)} />
        {Array.from({ length: count }, (_, i) => {
          const h = barHeight(i, currentTime, count, duration) * maxH;
          const angle = (i / count) * Math.PI * 2;
          const x1 = size / 2 + Math.cos(angle) * innerR;
          const y1 = size / 2 + Math.sin(angle) * innerR;
          const x2 = size / 2 + Math.cos(angle) * (innerR + h);
          const y2 = size / 2 + Math.sin(angle) * (innerR + h);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={String(settings.color)} strokeWidth={3} strokeLinecap="round" />;
        })}
      </svg>
    </div>
  );
}

export const circularVisualizerTemplate: MotionTemplate = {
  id: "circular-visualizer",
  name: "Circular Visualizer",
  category: "audio",
  description: "Bars arranged in a full ring pulse outward from a solid center dot — a bold radial audio display.",
  tags: ["circular", "visualizer", "audio", "radial", "loop"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "barCount", label: "Bar count", type: "slider", group: "Style", default: 48, min: 16, max: 80, step: 4 },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 280, min: 120, max: 500, step: 10 },
    { key: "color", label: "Bar color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "centerColor", label: "Center color", type: "color", group: "Style", default: "#16171B" },
    { key: "duration", label: "Loop length", type: "slider", group: "Animation", default: 1.5, min: 0.6, max: 3, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 1.5;
    return { clips: [], totalDuration: duration };
  },
  Component: CircularVisualizerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.barCount);
    const duration = Number(settings.duration);
    const s = Number(settings.size);
    const innerR = s * 0.22;
    const maxH = s * 0.2;
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.save();
    ctx.fillStyle = String(settings.centerColor);
    ctx.beginPath();
    ctx.arc(cx, cy, innerR * 0.85, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const h = barHeight(i, t, count, duration) * maxH;
      const angle = (i / count) * Math.PI * 2;
      const x1 = cx + Math.cos(angle) * innerR;
      const y1 = cy + Math.sin(angle) * innerR;
      const x2 = cx + Math.cos(angle) * (innerR + h);
      const y2 = cy + Math.sin(angle) * (innerR + h);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  },
};
