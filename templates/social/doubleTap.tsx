import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  {
    property: "scale",
    keyframes: [
      { time: 0, value: 0 },
      { time: 0.4, value: 1.3, easing: "cubicOut" },
      { time: 0.6, value: 1.1, easing: "cubicOut" },
      { time: 1, value: 1.4, easing: "cubicIn" },
    ],
  },
  {
    property: "opacity",
    keyframes: [
      { time: 0, value: 0 },
      { time: 0.15, value: 1, easing: "linear" },
      { time: 0.7, value: 1 },
      { time: 1, value: 0, easing: "cubicIn" },
    ],
  },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("double-tap-heart", Number(settings.duration), TRACKS, Number(settings.delay));
}

function DoubleTapComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("double-tap-heart")} width={size} height={size} viewBox="0 0 24 24" fill="#FFFFFF" style={{ filter: "drop-shadow(0 4px 20px rgba(0,0,0,0.4))" }}>
        <path d="M12 21s-6.7-4.35-9.3-8.1C1 10.2 1.4 6.9 4 5.2c2.2-1.4 4.9-.7 6.4 1.1.4.5.9 1.1 1.6 1.9.7-.8 1.2-1.4 1.6-1.9 1.5-1.8 4.2-2.5 6.4-1.1 2.6 1.7 3 5 1.3 7.7C18.7 16.65 12 21 12 21z" />
      </svg>
    </div>
  );
}

export const doubleTapTemplate: MotionTemplate = {
  id: "double-tap",
  name: "Double Tap",
  category: "social",
  description: "A big white heart bursts in the center and fades — the classic double-tap-to-like overlay.",
  tags: ["double tap", "like", "heart", "social", "instagram"],
  style: ["Playful", "Minimal"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 160, min: 60, max: 360, step: 10 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.9, min: 0.5, max: 1.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.2 }),
  Component: DoubleTapComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 20;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale * s, scale * s);
    ctx.translate(-12, -12);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill(new Path2D("M12 21s-6.7-4.35-9.3-8.1C1 10.2 1.4 6.9 4 5.2c2.2-1.4 4.9-.7 6.4 1.1.4.5.9 1.1 1.6 1.9.7-.8 1.2-1.4 1.6-1.9 1.5-1.8 4.2-2.5 6.4-1.1 2.6 1.7 3 5 1.3 7.7C18.7 16.65 12 21 12 21z"));
    ctx.restore();
  },
};
