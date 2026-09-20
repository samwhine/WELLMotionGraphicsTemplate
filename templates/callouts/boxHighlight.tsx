import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function BoxHighlightComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const pad = Number(settings.padding);
  const radius = Number(settings.cornerRadius);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <span className="relative inline-block px-2 py-1">
        <span
          className="relative z-10"
          style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.textColor) }}
        >
          {String(settings.text)}
        </span>
        <svg
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: -pad,
            width: `calc(100% + ${pad * 2}px)`,
            height: `calc(100% + ${pad * 2}px)`,
            pointerEvents: "none",
          }}
        >
          <rect
            x={2}
            y={2}
            width={96}
            height={56}
            rx={radius}
            pathLength={100}
            fill="none"
            stroke={String(settings.boxColor)}
            strokeWidth={Number(settings.thickness)}
            vectorEffect="non-scaling-stroke"
            style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress * 100 }}
          />
        </svg>
      </span>
    </div>
  );
}

export const boxHighlightTemplate: MotionTemplate = {
  id: "box-highlight",
  name: "Box Highlight",
  category: "callouts",
  description: "A rectangle draws itself around a word or number — a sharp, structured way to call it out.",
  tags: ["box", "highlight", "callout", "annotation", "rectangle"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "$1,240" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "boxColor", label: "Box color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 4, min: 1, max: 10, step: 1 },
    { key: "cornerRadius", label: "Corner radius", type: "slider", group: "Style", default: 8, min: 0, max: 28, step: 1 },
    { key: "padding", label: "Padding", type: "slider", group: "Style", default: 14, min: 4, max: 40, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.15, min: 0, max: 1.5, step: 0.05 },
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
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: BoxHighlightComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);
    const pad = Number(settings.padding);
    const radius = Number(settings.cornerRadius);
    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const metrics = ctx.measureText(text);
    const w = metrics.width + pad * 2;
    const h = fontSize * 1.2 + pad * 2;
    const x = size.width / 2 - w / 2;
    const y = size.height / 2 - h / 2;

    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, size.width / 2, size.height / 2);

    // Progressive perimeter reveal starting from top-left, clockwise.
    const perimeter = 2 * (w + h) - 8 * radius + 2 * Math.PI * radius;
    const drawn = perimeter * progress;
    ctx.strokeStyle = String(settings.boxColor);
    ctx.lineWidth = Number(settings.thickness);
    ctx.lineCap = "round";
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.setLineDash([drawn, perimeter]);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  },
};
