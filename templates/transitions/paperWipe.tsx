import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function PaperWipeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const xPct = (progress - 1) * 100;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.toColor) }}>
      <div
        className="absolute inset-y-0"
        style={{
          left: 0,
          width: "100%",
          background: String(settings.fromColor),
          transform: `translateX(${xPct}%) skewX(-6deg)`,
          boxShadow: "8px 0 24px rgba(0,0,0,0.3)",
        }}
      />
    </div>
  );
}

export const paperWipeTemplate: MotionTemplate = {
  id: "paper-wipe",
  name: "Paper Wipe",
  category: "transitions",
  description: "A skewed paper-like panel slides off to the side, revealing the next scene — a page-turn style wipe.",
  tags: ["paper", "wipe", "transition", "page", "editorial"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fromColor", label: "From color", type: "color", group: "Style", default: "#F1EBDD" },
    { key: "toColor", label: "To color", type: "color", group: "Style", default: "#0B0C0F" },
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
  Component: PaperWipeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    ctx.save();
    ctx.fillStyle = String(settings.toColor);
    ctx.fillRect(0, 0, size.width, size.height);
    const xOff = (progress - 1) * size.width;
    const skew = -6 * (Math.PI / 180);
    ctx.save();
    ctx.transform(1, 0, Math.tan(skew), 1, xOff, 0);
    ctx.fillStyle = String(settings.fromColor);
    ctx.fillRect(-size.height * Math.abs(Math.tan(skew)), 0, size.width + size.height * Math.abs(Math.tan(skew)), size.height);
    ctx.restore();
    ctx.restore();
  },
};
