import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("dm-popup", duration, [track("y", -30, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function DmPopupComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-start justify-center overflow-hidden pt-[8%] px-8">
      <div
        ref={bind("dm-popup")}
        className="flex w-full items-center gap-3"
        style={{ maxWidth: 340, background: String(settings.cardColor), borderRadius: 14, padding: fontSize * 0.6, boxShadow: "0 12px 30px rgba(0,0,0,0.35)" }}
      >
        <div
          style={{
            width: fontSize * 1.8,
            height: fontSize * 1.8,
            borderRadius: "50%",
            background: String(settings.avatarColor),
            flexShrink: 0,
          }}
        />
        <div className="flex flex-col overflow-hidden">
          <div style={{ fontSize: fontSize * 0.75, fontWeight: 700, color: String(settings.textColor) }}>{String(settings.name)}</div>
          <div style={{ fontSize: fontSize * 0.65, color: String(settings.subColor), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {String(settings.message)}
          </div>
        </div>
      </div>
    </div>
  );
}

export const dmPopupTemplate: MotionTemplate = {
  id: "dm-popup",
  name: "DM Popup",
  category: "social",
  description: "A direct message notification card drops in from the top — like a fresh incoming DM alert.",
  tags: ["dm", "message", "notification", "social", "popup"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "name", label: "Sender name", type: "text", group: "Text", default: "Alex Chen" },
    { key: "message", label: "Message preview", type: "text", group: "Text", default: "Hey! Did you see the new update?" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 24, min: 14, max: 40, step: 1 },
    { key: "textColor", label: "Name color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "subColor", label: "Message color", type: "color", group: "Text", default: "#9AA0AC" },
    { key: "cardColor", label: "Card color", type: "color", group: "Style", default: "#16171B" },
    { key: "avatarColor", label: "Avatar color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: DmPopupComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const w = Math.min(size.width * 0.85, 340);
    const pad = fontSize * 0.6;
    const avatarSize = fontSize * 1.8;
    const h = avatarSize + pad * 2;
    const left = size.width / 2 - w / 2;
    const top = size.height * 0.08 + y;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = String(settings.cardColor);
    roundRect(ctx, left, top, w, h, 14);
    ctx.fill();
    ctx.shadowColor = "transparent";

    const avatarX = left + pad + avatarSize / 2;
    const avatarY = top + h / 2;
    ctx.fillStyle = String(settings.avatarColor);
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarSize / 2, 0, Math.PI * 2);
    ctx.fill();

    const textX = left + pad * 2 + avatarSize;
    ctx.textAlign = "left";
    ctx.font = `700 ${fontSize * 0.75}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.textColor);
    ctx.fillText(String(settings.name), textX, avatarY - fontSize * 0.4);
    ctx.font = `400 ${fontSize * 0.65}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.subColor);
    ctx.fillText(String(settings.message), textX, avatarY + fontSize * 0.4, w - (textX - left) - pad);
    ctx.restore();
  },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
