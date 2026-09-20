import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

// A jagged tear edge as a clip-path polygon, parameterized by reveal progress.
function tearClipPath(progress: number) {
  const x = progress * 100;
  const jags = [0, 3, -2, 4, -3, 2, 0];
  const points = jags.map((j, i) => `${Math.max(0, x + j)}% ${(i / (jags.length - 1)) * 100}%`);
  return `polygon(0% 0%, ${points.join(", ")}, 0% 100%)`;
}

function PaperTearComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backColor) }}>
      <div className="absolute inset-0" style={{ background: String(settings.paperColor), clipPath: tearClipPath(progress) }} />
    </div>
  );
}

export const paperTearTemplate: MotionTemplate = {
  id: "paper-tear",
  name: "Paper Tear",
  category: "editorial",
  description: "A jagged torn-paper edge rips left to right, revealing what's behind — a rough, physical reveal.",
  tags: ["paper", "tear", "rip", "editorial", "reveal"],
  style: ["Editorial", "Hand-drawn"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "paperColor", label: "Paper color", type: "color", group: "Style", default: "#F1EBDD" },
    { key: "backColor", label: "Back color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicInOut",
      advanced: true,
      options: [
        { label: "Cubic In Out", value: "cubicInOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: PaperTearComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    ctx.save();
    ctx.fillStyle = String(settings.backColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.paperColor);
    const jags = [0, 3, -2, 4, -3, 2, 0];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    jags.forEach((j, i) => {
      const x = ((progress * 100 + j) / 100) * size.width;
      const y = (i / (jags.length - 1)) * size.height;
      ctx.lineTo(Math.max(0, x), y);
    });
    ctx.lineTo(0, size.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};
