import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

// A loose, imperfect scribble loop — not a clean ellipse — for a hand-drawn feel.
const SCRIBBLE_D =
  "M 20 50 C 10 25, 35 5, 55 8 C 78 12, 92 30, 85 50 C 80 68, 55 78, 30 70 C 15 65, 12 55, 22 48 C 35 40, 55 42, 65 50";

function ScribbleComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const pad = Number(settings.padding);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <span className="relative inline-block px-2 py-1">
        <span className="relative z-10" style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.textColor) }}>
          {String(settings.text)}
        </span>
        <svg
          viewBox="0 0 100 90"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: -pad,
            width: `calc(100% + ${pad * 2}px)`,
            height: `calc(100% + ${pad * 2}px)`,
            pointerEvents: "none",
          }}
        >
          <path
            d={SCRIBBLE_D}
            pathLength={100}
            fill="none"
            stroke={String(settings.color)}
            strokeWidth={Number(settings.thickness)}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress * 100 }}
          />
        </svg>
      </span>
    </div>
  );
}

export const scribbleTemplate: MotionTemplate = {
  id: "scribble-circle",
  name: "Scribble",
  category: "callouts",
  description: "A loose, hand-drawn scribble loop circles a word — a casual, energetic way to call it out.",
  tags: ["scribble", "callout", "hand-drawn", "circle", "annotation"],
  style: ["Hand-drawn", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "this!" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "color", label: "Scribble color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 4, min: 2, max: 10, step: 1 },
    { key: "padding", label: "Padding", type: "slider", group: "Style", default: 20, min: 6, max: 48, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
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
  Component: ScribbleComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);
    const pad = Number(settings.padding);
    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const metrics = ctx.measureText(text);
    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, size.width / 2, size.height / 2);

    // Approximate the scribble as a progressively-revealed ellipse arc.
    const rx = metrics.width / 2 + pad;
    const ry = fontSize / 2 + pad * 0.8;
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = Number(settings.thickness);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(size.width / 2, size.height / 2, rx, ry, -0.15, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2.2);
    ctx.stroke();
    ctx.restore();
  },
};
