import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function DigitalWipeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const cols = Number(settings.cols);
  const rows = Number(settings.rows);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.fromColor) }}>
      <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
        {Array.from({ length: cols * rows }, (_, i) => {
          const threshold = seededRandom(i * 7.3);
          const on = progress > threshold;
          return <div key={i} style={{ background: on ? String(settings.toColor) : "transparent" }} />;
        })}
      </div>
    </div>
  );
}

export const digitalWipeTemplate: MotionTemplate = {
  id: "digital-wipe",
  name: "Digital Wipe",
  category: "transitions",
  description: "Pixel blocks flip to the new color in a random scan pattern — a glitchy, digital scene transition.",
  tags: ["digital", "wipe", "transition", "pixel", "glitch"],
  style: ["Digital", "Glitch"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fromColor", label: "From color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "toColor", label: "To color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "cols", label: "Columns", type: "slider", group: "Style", default: 16, min: 6, max: 32, step: 2 },
    { key: "rows", label: "Rows", type: "slider", group: "Style", default: 10, min: 4, max: 20, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "linear",
      advanced: true,
      options: [
        { label: "Linear", value: "linear" },
        { label: "Cubic In Out", value: "cubicInOut" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: DigitalWipeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const cols = Number(settings.cols);
    const rows = Number(settings.rows);
    const cellW = size.width / cols;
    const cellH = size.height / rows;
    ctx.save();
    ctx.fillStyle = String(settings.fromColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.toColor);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const threshold = seededRandom(i * 7.3);
        if (progress > threshold) {
          ctx.fillRect(c * cellW, r * cellH, cellW + 1, cellH + 1);
        }
      }
    }
    ctx.restore();
  },
};
