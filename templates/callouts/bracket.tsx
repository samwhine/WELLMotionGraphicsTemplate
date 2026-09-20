import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function BracketComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const pad = Number(settings.padding);
  const armLen = 18 * progress;
  const thickness = Number(settings.thickness);

  const Corner = ({ x, y, sx, sy }: { x: number; y: number; sx: number; sy: number }) => (
    <path
      d={`M ${x} ${y + sy * armLen} L ${x} ${y} L ${x + sx * armLen} ${y}`}
      fill="none"
      stroke={String(settings.color)}
      strokeWidth={thickness}
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
  );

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
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: -pad,
            width: `calc(100% + ${pad * 2}px)`,
            height: `calc(100% + ${pad * 2}px)`,
            pointerEvents: "none",
          }}
        >
          <Corner x={2} y={2} sx={1} sy={1} />
          <Corner x={98} y={2} sx={-1} sy={1} />
          <Corner x={2} y={98} sx={1} sy={-1} />
          <Corner x={98} y={98} sx={-1} sy={-1} />
        </svg>
      </span>
    </div>
  );
}

export const bracketTemplate: MotionTemplate = {
  id: "bracket-frame",
  name: "Bracket",
  category: "callouts",
  description: "Four corner brackets draw in around a word, like a camera autofocus frame locking on.",
  tags: ["bracket", "focus", "callout", "annotation", "frame"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "focus" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "color", label: "Bracket color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 3, min: 1, max: 8, step: 1 },
    { key: "padding", label: "Padding", type: "slider", group: "Style", default: 20, min: 6, max: 48, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.35, min: 0.15, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.1, min: 0, max: 1.5, step: 0.05 },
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
  Component: BracketComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);
    const pad = Number(settings.padding);
    const thickness = Number(settings.thickness);
    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const metrics = ctx.measureText(text);
    const w = metrics.width + pad * 2;
    const h = fontSize * 1.2 + pad * 2;
    const x = size.width / 2 - w / 2;
    const y = size.height / 2 - h / 2;
    const armLen = 18 * progress;

    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, size.width / 2, size.height / 2);

    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = thickness;
    ctx.lineCap = "round";
    const corners: [number, number, number, number][] = [
      [x, y, 1, 1],
      [x + w, y, -1, 1],
      [x, y + h, 1, -1],
      [x + w, y + h, -1, -1],
    ];
    corners.forEach(([cx, cy, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * armLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * armLen, cy);
      ctx.stroke();
    });
    ctx.restore();
  },
};
