import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function barHeight(index: number, seconds: number, duration: number) {
  const phase = index * 0.6;
  const harmonic = 1 + (index % 3);
  const angle = (seconds / duration) * Math.PI * 2 * harmonic + phase;
  return 0.2 + 0.8 * Math.abs(Math.sin(angle));
}

function EqualizerComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const barCount = Number(settings.barCount);
  const duration = Number(settings.duration);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div className="flex h-[50%] w-full items-center justify-center gap-[3px]">
        {Array.from({ length: barCount }, (_, i) => {
          const h = barHeight(i, currentTime, duration);
          return (
            <div key={i} style={{ width: `${100 / (barCount * 1.5)}%`, height: "100%", display: "flex", alignItems: "center" }}>
              <div style={{ width: "100%", height: `${h * 100}%`, background: String(settings.color), borderRadius: 999 }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const equalizerTemplate: MotionTemplate = {
  id: "equalizer",
  name: "Equalizer",
  category: "audio",
  description: "Symmetric bars bounce up and down around the center line, looping — a classic stereo EQ display.",
  tags: ["equalizer", "eq", "audio", "bars", "loop"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "barCount", label: "Bar count", type: "slider", group: "Style", default: 20, min: 8, max: 40, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "duration", label: "Loop length", type: "slider", group: "Animation", default: 1, min: 0.4, max: 2.5, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 1;
    return { clips: [], totalDuration: duration };
  },
  Component: EqualizerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const barCount = Number(settings.barCount);
    const duration = Number(settings.duration);
    const gap = 3;
    const areaWidth = size.width * 0.8;
    const barWidth = areaWidth / (barCount * 1.5);
    const totalWidth = barCount * barWidth + (barCount - 1) * gap;
    const startX = (size.width - totalWidth) / 2;
    const cy = size.height / 2;
    const maxH = size.height * 0.45;

    ctx.save();
    ctx.fillStyle = String(settings.color);
    for (let i = 0; i < barCount; i++) {
      const h = barHeight(i, t, duration) * maxH;
      const x = startX + i * (barWidth + gap);
      const r = Math.min(barWidth / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, cy - h / 2);
      ctx.arcTo(x + barWidth, cy - h / 2, x + barWidth, cy + h / 2, r);
      ctx.arcTo(x + barWidth, cy + h / 2, x, cy + h / 2, r);
      ctx.arcTo(x, cy + h / 2, x, cy - h / 2, r);
      ctx.arcTo(x, cy - h / 2, x + barWidth, cy - h / 2, r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },
};
