import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(fromColor: string, toColor: string): Track[] {
  return [
    {
      property: "scale",
      keyframes: [
        { time: 0, value: 0 },
        { time: 0.55, value: 1.25, easing: "cubicOut" },
        { time: 0.8, value: 0.95, easing: "cubicOut" },
        { time: 1, value: 1, easing: "cubicOut" },
      ],
    },
    {
      property: "color",
      keyframes: [
        { time: 0, value: fromColor },
        { time: 0.4, value: toColor },
      ],
    },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("like-heart", duration, buildTracks(String(settings.outlineColor), String(settings.fillColor)), delay);
}

function LikeButtonComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("like-heart")} width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 21s-6.7-4.35-9.3-8.1C1 10.2 1.4 6.9 4 5.2c2.2-1.4 4.9-.7 6.4 1.1.4.5.9 1.1 1.6 1.9.7-.8 1.2-1.4 1.6-1.9 1.5-1.8 4.2-2.5 6.4-1.1 2.6 1.7 3 5 1.3 7.7C18.7 16.65 12 21 12 21z" />
      </svg>
    </div>
  );
}

export const likeButtonTemplate: MotionTemplate = {
  id: "like-button",
  name: "Like",
  category: "social",
  description: "A heart icon pops in and fills with color — the classic social 'like' micro-interaction.",
  tags: ["like", "heart", "social", "icon", "reaction"],
  style: ["Playful", "Minimal"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 140, min: 48, max: 320, step: 4 },
    { key: "outlineColor", label: "Outline color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "fillColor", label: "Fill color", type: "color", group: "Style", default: "#FF5B7A" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: LikeButtonComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const s = Number(settings.size);
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale * (s / 24), scale * (s / 24));
    ctx.translate(-12, -12);
    ctx.fillStyle = String(frame.color ?? settings.fillColor);
    const path = new Path2D(
      "M12 21s-6.7-4.35-9.3-8.1C1 10.2 1.4 6.9 4 5.2c2.2-1.4 4.9-.7 6.4 1.1.4.5.9 1.1 1.6 1.9.7-.8 1.2-1.4 1.6-1.9 1.5-1.8 4.2-2.5 6.4-1.1 2.6 1.7 3 5 1.3 7.7C18.7 16.65 12 21 12 21z"
    );
    ctx.fill(path);
    ctx.restore();
  },
};
