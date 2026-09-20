import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function TriangleRevealComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const scale = progress * 3;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <polygon points="50,10 90,85 10,85" fill={String(settings.color)} style={{ transformOrigin: "50px 60px", transform: `scale(${scale})` }} />
      </svg>
    </div>
  );
}

export const triangleRevealTemplate: MotionTemplate = {
  id: "triangle-reveal",
  name: "Triangle Reveal",
  category: "shapes",
  description: "A triangle grows from the center to fill the frame with color — a sharp, angular reveal.",
  tags: ["triangle", "shape", "reveal", "geometric", "minimal"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Reveal color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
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
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: TriangleRevealComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const scale = progress * 3;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.color);
    const cx = size.width / 2;
    const cy = size.height * 0.6;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-size.width / 2, -size.height * 0.6);
    ctx.beginPath();
    ctx.moveTo(size.width * 0.5, size.height * 0.1);
    ctx.lineTo(size.width * 0.9, size.height * 0.85);
    ctx.lineTo(size.width * 0.1, size.height * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};
