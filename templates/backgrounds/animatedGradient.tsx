import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function AnimatedGradientComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const duration = Number(settings.duration);
  const angle = (currentTime / duration) * 360;

  return (
    <div
      className="h-full w-full"
      style={{
        background: `linear-gradient(${angle}deg, ${String(settings.colorA)}, ${String(settings.colorB)})`,
      }}
    />
  );
}

export const animatedGradientTemplate: MotionTemplate = {
  id: "animated-gradient",
  name: "Animated Gradient",
  category: "backgrounds",
  description: "A two-color gradient slowly rotates through 360°, looping seamlessly — a soft, ambient backdrop.",
  tags: ["gradient", "background", "loop", "ambient", "color"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "colorA", label: "Color A", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "colorB", label: "Color B", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Rotation duration", type: "slider", group: "Animation", default: 6, min: 2, max: 20, step: 1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 6;
    return { clips: [], totalDuration: duration };
  },
  Component: AnimatedGradientComponent,
  drawFrame: (ctx, settings, t, size) => {
    const duration = Number(settings.duration);
    const angleDeg = (t / duration) * 360;
    const rad = (angleDeg * Math.PI) / 180;
    const cx = size.width / 2;
    const cy = size.height / 2;
    const len = Math.hypot(size.width, size.height) / 2;
    const x0 = cx - Math.cos(rad) * len;
    const y0 = cy - Math.sin(rad) * len;
    const x1 = cx + Math.cos(rad) * len;
    const y1 = cy + Math.sin(rad) * len;
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, String(settings.colorA));
    gradient.addColorStop(1, String(settings.colorB));
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.restore();
  },
};
