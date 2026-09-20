import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function ringFrame(index: number, seconds: number, count: number, bpm: number) {
  const beatDuration = 60 / bpm;
  const stagger = beatDuration / count;
  const local = ((seconds - index * stagger) % beatDuration + beatDuration) % beatDuration;
  const progress = local / beatDuration;
  return { scale: 0.4 + progress * 0.8, opacity: 1 - progress };
}

function FrequencyRingsComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.ringCount);
  const bpm = Number(settings.bpm);
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className="relative" style={{ width: size, height: size }}>
        {Array.from({ length: count }, (_, i) => {
          const f = ringFrame(i, currentTime, count, bpm);
          return (
            <div
              key={i}
              className="absolute inset-0 rounded-full"
              style={{ border: `2px solid ${String(settings.color)}`, transform: `scale(${f.scale})`, opacity: f.opacity }}
            />
          );
        })}
        <div className="absolute inset-0 flex items-center justify-center">
          <div style={{ width: size * 0.3, height: size * 0.3, borderRadius: "50%", background: String(settings.color) }} />
        </div>
      </div>
    </div>
  );
}

export const frequencyRingsTemplate: MotionTemplate = {
  id: "frequency-rings",
  name: "Frequency Rings",
  category: "audio",
  description: "Concentric rings pulse outward from a center dot in time with a BPM beat, looping continuously.",
  tags: ["frequency", "rings", "audio", "bpm", "loop", "visualizer"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 260, min: 100, max: 500, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "ringCount", label: "Ring count", type: "slider", group: "Style", default: 3, min: 1, max: 6, step: 1 },
    { key: "bpm", label: "BPM", type: "slider", group: "Animation", default: 120, min: 60, max: 180, step: 1 },
  ],
  render: (settings) => {
    const bpm = Number(settings.bpm) || 120;
    return { clips: [], totalDuration: 60 / bpm };
  },
  Component: FrequencyRingsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.ringCount);
    const bpm = Number(settings.bpm);
    const s = Number(settings.size);
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    for (let i = 0; i < count; i++) {
      const f = ringFrame(i, t, count, bpm);
      ctx.globalAlpha = f.opacity;
      ctx.beginPath();
      ctx.arc(cx, cy, (s / 2) * f.scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
