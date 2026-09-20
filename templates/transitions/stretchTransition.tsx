import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function StretchTransitionComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const stretchPhase = Math.min(1, progress / 0.6);
  const snapPhase = Math.max(0, (progress - 0.6) / 0.4);
  const scaleY = 1 + stretchPhase * 2.5 * (1 - snapPhase);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.fromColor) }}>
      <div
        className="absolute inset-0"
        style={{ background: String(settings.toColor), transform: `scaleY(${scaleY})`, transformOrigin: "center", opacity: snapPhase > 0 ? 1 : stretchPhase }}
      />
    </div>
  );
}

export const stretchTransitionTemplate: MotionTemplate = {
  id: "stretch-transition",
  name: "Stretch",
  category: "transitions",
  description: "A color panel stretches vertically to fill the frame then snaps flat — an elastic scene change.",
  tags: ["stretch", "transition", "elastic", "snap"],
  style: ["Playful", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fromColor", label: "From color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "toColor", label: "To color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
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
  Component: StretchTransitionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const stretchPhase = Math.min(1, progress / 0.6);
    const snapPhase = Math.max(0, (progress - 0.6) / 0.4);
    const scaleY = 1 + stretchPhase * 2.5 * (1 - snapPhase);
    ctx.save();
    ctx.fillStyle = String(settings.fromColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = snapPhase > 0 ? 1 : stretchPhase;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(1, scaleY);
    ctx.fillStyle = String(settings.toColor);
    ctx.fillRect(-size.width / 2, -size.height / 2, size.width, size.height);
    ctx.restore();
  },
};
