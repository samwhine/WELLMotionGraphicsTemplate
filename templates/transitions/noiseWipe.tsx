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

function NoiseWipeComponent({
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
  const frameSeed = Math.floor(currentTime * 24);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.fromColor) }}>
      <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
        {Array.from({ length: cols * rows }, (_, i) => {
          const noise = seededRandom(i * 3.7 + frameSeed * 0.7);
          const on = progress > noise;
          return <div key={i} style={{ background: on ? String(settings.toColor) : "transparent" }} />;
        })}
      </div>
    </div>
  );
}

export const noiseWipeTemplate: MotionTemplate = {
  id: "noise-wipe",
  name: "Noise Wipe",
  category: "transitions",
  description: "Flickering static noise blocks resolve into the next scene as the threshold rises — a broadcast-static cut.",
  tags: ["noise", "wipe", "transition", "static", "tv"],
  style: ["Retro", "Glitch"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fromColor", label: "From color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "toColor", label: "To color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "cols", label: "Columns", type: "slider", group: "Style", default: 20, min: 8, max: 40, step: 2 },
    { key: "rows", label: "Rows", type: "slider", group: "Style", default: 30, min: 12, max: 50, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.3, max: 1.5, step: 0.05 },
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
  Component: NoiseWipeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const cols = Number(settings.cols);
    const rows = Number(settings.rows);
    const frameSeed = Math.floor(t * 24);
    const cellW = size.width / cols;
    const cellH = size.height / rows;
    ctx.save();
    ctx.fillStyle = String(settings.fromColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.toColor);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const noise = seededRandom(i * 3.7 + frameSeed * 0.7);
        if (progress > noise) {
          ctx.fillRect(c * cellW, r * cellH, cellW + 1, cellH + 1);
        }
      }
    }
    ctx.restore();
  },
};
