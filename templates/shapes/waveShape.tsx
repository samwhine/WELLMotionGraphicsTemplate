import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function WaveShapeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const fillProgress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const wavePhase = currentTime * Number(settings.waveSpeed);
  const levelPct = 100 - fillProgress * 100;

  const points: string[] = [];
  for (let x = 0; x <= 100; x += 5) {
    const y = levelPct + Math.sin(x / 15 + wavePhase) * 3;
    points.push(`${x},${y}`);
  }
  const path = `M0,100 L${points.join(" L")} L100,100 Z`;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={path} fill={String(settings.color)} />
      </svg>
    </div>
  );
}

export const waveShapeTemplate: MotionTemplate = {
  id: "wave-shape",
  name: "Wave Shape",
  category: "shapes",
  description: "A wavy liquid fill rises from the bottom of the frame with a gentle surface ripple — a fill-level meter.",
  tags: ["wave", "shape", "liquid", "fill", "reveal"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Fill color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "waveSpeed", label: "Wave speed", type: "slider", group: "Animation", default: 3, min: 1, max: 8, step: 0.5 },
    { key: "duration", label: "Fill duration", type: "slider", group: "Animation", default: 1.2, min: 0.4, max: 3, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicOut",
      advanced: true,
      options: [
        { label: "Cubic Out", value: "cubicOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.5 };
  },
  Component: WaveShapeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const fillProgress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const wavePhase = t * Number(settings.waveSpeed);
    const levelPct = 100 - fillProgress * 100;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.moveTo(0, size.height);
    for (let xPct = 0; xPct <= 100; xPct += 2) {
      const x = (xPct / 100) * size.width;
      const yPct = levelPct + Math.sin(xPct / 15 + wavePhase) * 3;
      const y = (yPct / 100) * size.height;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(size.width, size.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};
