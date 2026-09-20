import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/** Two bars that spread apart (pause) or converge into a triangle (play), by
 * interpolating each bar's corner points — a lightweight, dependency-free morph. */
function barsPath(p: number) {
  // p=0 => pause (two vertical bars), p=1 => play (triangle)
  const leftX1 = lerp(7, 7, p);
  const leftX2 = lerp(10, 18, p);
  const rightX1 = lerp(14, 7, p);
  const rightX2 = lerp(17, 7, p);
  const topY = 5;
  const midY = 12;
  const botY = 19;
  const leftTip = lerp(midY, midY, p);
  return `M ${leftX1} ${topY} L ${leftX2} ${lerp(topY, leftTip, p)} L ${leftX2} ${lerp(botY, leftTip, p)} L ${leftX1} ${botY} Z
          M ${rightX1} ${topY} L ${rightX2} ${topY} L ${rightX2} ${botY} L ${rightX1} ${botY} Z`;
}

function PlayPauseComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const p = String(settings.direction) === "toPlay" ? progress : 1 - progress;
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24">
        <path d={barsPath(p)} fill={String(settings.color)} />
      </svg>
    </div>
  );
}

export const playPauseTemplate: MotionTemplate = {
  id: "play-pause",
  name: "Play / Pause",
  category: "icons",
  description: "Two bars morph into a play triangle (or back) — a compact media-control transition.",
  tags: ["play", "pause", "media", "icon", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    {
      key: "direction",
      label: "Direction",
      type: "select",
      group: "Style",
      default: "toPlay",
      options: [
        { label: "Pause → Play", value: "toPlay" },
        { label: "Play → Pause", value: "toPause" },
      ],
    },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.35, min: 0.15, max: 0.8, step: 0.05 },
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
  Component: PlayPauseComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const p = String(settings.direction) === "toPlay" ? progress : 1 - progress;
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D(barsPath(p)));
    ctx.restore();
  },
};
