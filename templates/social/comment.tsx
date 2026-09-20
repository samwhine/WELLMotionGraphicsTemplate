import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const POP_TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 0 }, { time: 0.65, value: 1.15, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("comment-bubble", Number(settings.duration), POP_TRACKS, Number(settings.delay));
}

function CommentComponent({
  settings,
  bind,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const size = Number(settings.size);
  const dotPhase = Math.floor(currentTime * 3) % 3;
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("comment-bubble")} width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-4 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"
          fill={String(settings.color)}
          fillOpacity={0.15}
          stroke={String(settings.color)}
          strokeWidth={1.5}
        />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={9 + i * 3} cy={11} r={dotPhase === i ? 1.4 : 1} fill={String(settings.color)} />
        ))}
      </svg>
    </div>
  );
}

export const commentTemplate: MotionTemplate = {
  id: "comment",
  name: "Comment",
  category: "social",
  description: "A speech bubble pops in with an animated typing indicator — for comments and live chat moments.",
  tags: ["comment", "chat", "social", "icon", "typing"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 48, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 1.2 }),
  Component: CommentComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size) / 24;
    const dotPhase = Math.floor(t * 3) % 3;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale * s, scale * s);
    ctx.translate(-12, -12);
    ctx.fillStyle = String(settings.color);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = opacity * 0.15;
    ctx.fill(new Path2D("M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-4 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"));
    ctx.globalAlpha = opacity;
    ctx.stroke(new Path2D("M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-4 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"));
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(9 + i * 3, 11, dotPhase === i ? 1.4 : 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
