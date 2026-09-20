import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("chat-bubble", duration, [track("y", 20, 0, "cubicOut"), track("opacity", 0, 1, "easeOut"), track("scale", 0.9, 1, "cubicOut")], delay);
}

function ChatBubbleComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const isRight = String(settings.align) === "right";
  return (
    <div className={`flex h-full w-full items-center overflow-hidden px-8 ${isRight ? "justify-end" : "justify-start"}`}>
      <div
        ref={bind("chat-bubble")}
        style={{
          background: String(settings.bubbleColor),
          color: String(settings.textColor),
          fontSize: Number(settings.fontSize),
          padding: `${Number(settings.fontSize) * 0.5}px ${Number(settings.fontSize) * 0.8}px`,
          borderRadius: 20,
          borderBottomRightRadius: isRight ? 4 : 20,
          borderBottomLeftRadius: isRight ? 20 : 4,
          maxWidth: "70%",
        }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const chatBubbleTemplate: MotionTemplate = {
  id: "chat-bubble",
  name: "Chat Bubble",
  category: "social",
  description: "A messaging bubble slides up and settles into place — for DMs, group chats, and comment threads.",
  tags: ["chat", "message", "bubble", "social", "dm"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Message", type: "text", group: "Text", default: "on my way!" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 22, min: 14, max: 40, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#FFFFFF" },
    { key: "bubbleColor", label: "Bubble color", type: "color", group: "Style", default: "#5B8CFF" },
    {
      key: "align",
      label: "Alignment",
      type: "select",
      group: "Style",
      default: "right",
      options: [
        { label: "Right (sent)", value: "right" },
        { label: "Left (received)", value: "left" },
      ],
    },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: ChatBubbleComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const scale = Number(frame.scale ?? 1);
    const isRight = String(settings.align) === "right";
    const fontSize = Number(settings.fontSize);
    const text = String(settings.text);

    ctx.save();
    ctx.font = `400 ${fontSize}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(text).width;
    const padX = fontSize * 0.8;
    const padY = fontSize * 0.5;
    const w = textW + padX * 2;
    const h = fontSize + padY * 2;
    const x = isRight ? size.width * 0.92 - w : size.width * 0.08;
    const cy = size.height / 2 + y;

    ctx.globalAlpha = opacity;
    ctx.translate(x + w / 2, cy + h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-(x + w / 2), -(cy + h / 2));
    ctx.fillStyle = String(settings.bubbleColor);
    const r = 20;
    ctx.beginPath();
    ctx.moveTo(x + r, cy);
    ctx.arcTo(x + w, cy, x + w, cy + h, isRight ? 4 : r);
    ctx.arcTo(x + w, cy + h, x, cy + h, isRight ? r : 4);
    ctx.arcTo(x, cy + h, x, cy, r);
    ctx.arcTo(x, cy, x + w, cy, r);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + padX, cy + h / 2);
    ctx.restore();
  },
};
