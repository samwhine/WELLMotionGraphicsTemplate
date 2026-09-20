import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function ShapeWipeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const angle = Number(settings.angle);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.fromColor) }}>
      <div
        className="absolute"
        style={{
          inset: "-50%",
          background: String(settings.toColor),
          transform: `rotate(${angle}deg) translateX(${(progress - 1) * 150}%)`,
        }}
      />
    </div>
  );
}

export const shapeWipeTemplate: MotionTemplate = {
  id: "shape-wipe",
  name: "Shape Wipe",
  category: "transitions",
  description: "A large diagonal panel wipes across the frame at an angle, revealing the next color underneath.",
  tags: ["shape", "wipe", "transition", "diagonal", "minimal"],
  style: ["Minimal", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fromColor", label: "From color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "toColor", label: "To color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "angle", label: "Angle", type: "slider", group: "Style", default: 20, min: -45, max: 45, step: 5 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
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
  Component: ShapeWipeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const angle = (Number(settings.angle) * Math.PI) / 180;
    ctx.save();
    ctx.fillStyle = String(settings.fromColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate(angle);
    ctx.translate((progress - 1) * size.width * 1.5, 0);
    ctx.fillStyle = String(settings.toColor);
    ctx.fillRect(-size.width, -size.height, size.width * 2, size.height * 2);
    ctx.restore();
  },
};
