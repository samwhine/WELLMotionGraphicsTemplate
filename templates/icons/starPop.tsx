import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const SCALE_TRACK: Track = {
  property: "scale",
  keyframes: [
    { time: 0, value: 0 },
    { time: 0.65, value: 1.2, easing: "cubicOut" },
    { time: 1, value: 1, easing: "cubicOut" },
  ],
};
const ROTATE_TRACK: Track = {
  property: "rotation",
  keyframes: [
    { time: 0, value: -35 },
    { time: 1, value: 0, easing: "cubicOut" },
  ],
};
const OPACITY_TRACK: Track = {
  property: "opacity",
  keyframes: [
    { time: 0, value: 0 },
    { time: 0.2, value: 1, easing: "linear" },
    { time: 1, value: 1 },
  ],
};

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("star-icon", duration, [SCALE_TRACK, ROTATE_TRACK, OPACITY_TRACK], delay);
}

function StarPopComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("star-icon")} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={{ color: String(settings.color) }}>
        <path d="M12 2l2.9 6.9L22 9.6l-5.5 4.9 1.6 7.1L12 17.9 5.9 21.6l1.6-7.1L2 9.6l7.1-.7z" />
      </svg>
    </div>
  );
}

export const starPopTemplate: MotionTemplate = {
  id: "star-pop",
  name: "Star Pop",
  category: "icons",
  description: "A star spins in and pops to full size with a soft overshoot — for ratings, favorites, achievements.",
  tags: ["star", "icon", "favorite", "rating", "achievement"],
  style: ["Playful", "Minimal"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FFD65B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: StarPopComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const rotation = Number(frame.rotation ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale * s, scale * s);
    ctx.translate(-12, -12);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M12 2l2.9 6.9L22 9.6l-5.5 4.9 1.6 7.1L12 17.9 5.9 21.6l1.6-7.1L2 9.6l7.1-.7z"));
    ctx.restore();
  },
};
