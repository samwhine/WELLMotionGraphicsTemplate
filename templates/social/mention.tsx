import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 0 }, { time: 0.6, value: 1.1, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("mention", Number(settings.duration), TRACKS, Number(settings.delay));
}

function MentionComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        ref={bind("mention")}
        style={{
          background: String(settings.badgeColor),
          color: String(settings.textColor),
          fontSize,
          fontWeight: 600,
          padding: `${fontSize * 0.35}px ${fontSize * 0.7}px`,
          borderRadius: 999,
        }}
      >
        @{String(settings.username)}
      </div>
    </div>
  );
}

export const mentionTemplate: MotionTemplate = {
  id: "mention",
  name: "Mention",
  category: "social",
  description: "An @username pill pops in with a light overshoot — for tagging collaborators or creators.",
  tags: ["mention", "tag", "social", "username", "pop"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "username", label: "Username (no @)", type: "text", group: "Text", default: "creator" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 24, min: 14, max: 48, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "badgeColor", label: "Badge color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: MentionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const label = `@${String(settings.username)}`;

    ctx.save();
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(label).width;
    const padX = fontSize * 0.7;
    const padY = fontSize * 0.35;
    const w = textW + padX * 2;
    const h = fontSize + padY * 2;
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.globalAlpha = opacity;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    const left = cx - w / 2;
    const top = cy - h / 2;
    const r = h / 2;
    ctx.fillStyle = String(settings.badgeColor);
    ctx.beginPath();
    ctx.moveTo(left + r, top);
    ctx.arcTo(left + w, top, left + w, top + h, r);
    ctx.arcTo(left + w, top + h, left, top + h, r);
    ctx.arcTo(left, top + h, left, top, r);
    ctx.arcTo(left, top, left + w, top, r);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy);
    ctx.restore();
  },
};
