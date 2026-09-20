import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("profile-card", duration, [track("y", 16, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function SocialProfileCardComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div ref={bind("profile-card")} className="flex items-center gap-3">
        <div
          style={{
            width: fontSize * 2.2,
            height: fontSize * 2.2,
            borderRadius: "50%",
            background: String(settings.avatarColor),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: fontSize * 0.9,
          }}
        >
          {initials(String(settings.name))}
        </div>
        <div>
          <div style={{ fontSize, fontWeight: 700, color: String(settings.textColor) }}>{String(settings.name)}</div>
          <div style={{ fontSize: fontSize * 0.6, color: String(settings.handleColor) }}>{String(settings.handle)}</div>
        </div>
      </div>
    </div>
  );
}

export const socialProfileCardTemplate: MotionTemplate = {
  id: "social-profile-card",
  name: "Social Profile Card",
  category: "social",
  description: "An avatar and name/handle slide up together — for creator credits and profile intros.",
  tags: ["profile", "social", "avatar", "creator", "card"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "name", label: "Name", type: "text", group: "Text", default: "Jamie Rivera" },
    { key: "handle", label: "Handle", type: "text", group: "Text", default: "@jamierivera" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 24, min: 14, max: 48, step: 1 },
    { key: "textColor", label: "Name color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "handleColor", label: "Handle color", type: "color", group: "Text", default: "#9AA0AC" },
    { key: "avatarColor", label: "Avatar color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: SocialProfileCardComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const avatarSize = fontSize * 2.2;
    const gap = 12;
    const name = String(settings.name);
    const handle = String(settings.handle);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const nameW = ctx.measureText(name).width;
    ctx.font = `400 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
    const handleW = ctx.measureText(handle).width;
    const textW = Math.max(nameW, handleW);
    const totalW = avatarSize + gap + textW;
    const left = size.width / 2 - totalW / 2;
    const cy = size.height / 2 + y;

    ctx.fillStyle = String(settings.avatarColor);
    ctx.beginPath();
    ctx.arc(left + avatarSize / 2, cy, avatarSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${fontSize * 0.9}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials(name), left + avatarSize / 2, cy);

    const textLeft = left + avatarSize + gap;
    ctx.textAlign = "left";
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.textColor);
    ctx.fillText(name, textLeft, cy - fontSize * 0.55);
    ctx.font = `400 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.handleColor);
    ctx.fillText(handle, textLeft, cy + fontSize * 0.5);
    ctx.restore();
  },
};
