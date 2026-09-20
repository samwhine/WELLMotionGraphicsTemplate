import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function parseMessages(raw: string): { text: string; side: "left" | "right" }[] {
  return raw.split(";").map((part, i) => ({ text: part.trim(), side: i % 2 === 0 ? "left" : "right" }));
}

function bubbleProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function ChatBubbleGroupComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const messages = parseMessages(String(settings.messages));
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full flex-col items-stretch justify-center gap-3 overflow-hidden px-10">
      {messages.map((m, i) => {
        const p = bubbleProgress(i, currentTime, stagger, duration);
        const isRight = m.side === "right";
        return (
          <div key={i} className={`flex ${isRight ? "justify-end" : "justify-start"}`} style={{ opacity: p, transform: `translateY(${(1 - p) * 10}px) scale(${0.85 + p * 0.15})` }}>
            <div
              style={{
                background: isRight ? String(settings.rightColor) : String(settings.leftColor),
                color: isRight ? String(settings.rightTextColor) : String(settings.leftTextColor),
                fontSize,
                padding: `${fontSize * 0.5}px ${fontSize * 0.8}px`,
                borderRadius: 18,
                borderBottomRightRadius: isRight ? 4 : 18,
                borderBottomLeftRadius: isRight ? 18 : 4,
                maxWidth: "70%",
              }}
            >
              {m.text}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export const chatBubbleGroupTemplate: MotionTemplate = {
  id: "chat-bubble-group",
  name: "Chat Bubble Group",
  category: "social",
  description: "A back-and-forth chat conversation pops in bubble by bubble — for DM threads and message replays.",
  tags: ["chat", "conversation", "social", "bubbles", "stagger"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "messages", label: "Messages (semicolon-separated)", type: "text", group: "Text", default: "hey, you free later?; yeah what's up; wanna grab coffee?" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 20, min: 14, max: 36, step: 1 },
    { key: "leftTextColor", label: "Left text color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "rightTextColor", label: "Right text color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "leftColor", label: "Left bubble color", type: "color", group: "Style", default: "#E9E9EC" },
    { key: "rightColor", label: "Right bubble color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.4, min: 0.15, max: 1, step: 0.05 },
    { key: "duration", label: "Duration per bubble", type: "slider", group: "Animation", default: 0.35, min: 0.15, max: 0.7, step: 0.05 },
  ],
  render: (settings) => {
    const messages = parseMessages(String(settings.messages));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: messages.length * stagger + duration + 0.3 };
  },
  Component: ChatBubbleGroupComponent,
  drawFrame: (ctx, settings, t, size) => {
    const messages = parseMessages(String(settings.messages));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const fontSize = Number(settings.fontSize);
    const gap = fontSize * 0.6;
    const bubbleH = fontSize * 2;
    const totalH = messages.length * bubbleH + (messages.length - 1) * gap;
    let y = size.height / 2 - totalH / 2;

    ctx.save();
    ctx.font = `400 ${fontSize}px Inter, system-ui, sans-serif`;
    messages.forEach((m, i) => {
      const p = bubbleProgress(i, t, stagger, duration);
      if (p <= 0.01) {
        y += bubbleH + gap;
        return;
      }
      const isRight = m.side === "right";
      const textW = Math.min(ctx.measureText(m.text).width, size.width * 0.5);
      const padX = fontSize * 0.8;
      const padY = fontSize * 0.5;
      const w = textW + padX * 2;
      const h = fontSize + padY * 2;
      const x = isRight ? size.width * 0.92 - w : size.width * 0.08;
      const scale = 0.85 + p * 0.15;
      const yOff = (1 - p) * 10;

      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(x + w / 2, y + h / 2 + yOff);
      ctx.scale(scale, scale);
      ctx.translate(-(x + w / 2), -(y + h / 2 + yOff));
      ctx.fillStyle = isRight ? String(settings.rightColor) : String(settings.leftColor);
      const r = 18;
      ctx.beginPath();
      ctx.moveTo(x + r, y + yOff);
      ctx.arcTo(x + w, y + yOff, x + w, y + yOff + h, isRight ? 4 : r);
      ctx.arcTo(x + w, y + yOff + h, x, y + yOff + h, isRight ? r : 4);
      ctx.arcTo(x, y + yOff + h, x, y + yOff, r);
      ctx.arcTo(x, y + yOff, x + w, y + yOff, r);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isRight ? String(settings.rightTextColor) : String(settings.leftTextColor);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(m.text, x + padX, y + yOff + h / 2, textW);
      ctx.restore();

      y += bubbleH + gap;
    });
    ctx.restore();
  },
};
