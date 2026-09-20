import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function CircleRevealComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  // 75% covers the full frame comfortably from a centered circle at any aspect ratio.
  const radiusPct = progress * 75;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        className="absolute inset-0"
        style={{
          background: String(settings.circleColor),
          clipPath: `circle(${radiusPct}% at 50% 50%)`,
        }}
      />
    </div>
  );
}

export const circleRevealTemplate: MotionTemplate = {
  id: "circle-reveal",
  name: "Circle Reveal",
  category: "shapes",
  description: "A circle grows from the center to fill the frame with a new color — a clean spotlight-open reveal.",
  tags: ["circle", "reveal", "shape", "mask", "spotlight"],
  style: ["Minimal", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "circleColor", label: "Reveal color", type: "color", group: "Style", default: "#5B8CFF" },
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
        { label: "Expo Out", value: "expoOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: CircleRevealComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    const maxR = Math.hypot(size.width, size.height) / 2;
    ctx.fillStyle = String(settings.circleColor);
    ctx.beginPath();
    ctx.arc(size.width / 2, size.height / 2, maxR * progress, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
