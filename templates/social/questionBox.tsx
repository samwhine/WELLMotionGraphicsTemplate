import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("question-box", duration, [track("scale", 0.85, 1, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function QuestionBoxComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-12">
      <div
        ref={bind("question-box")}
        style={{
          width: "100%",
          maxWidth: 360,
          background: String(settings.cardColor),
          borderRadius: 20,
          padding: fontSize,
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: fontSize * 0.6, color: String(settings.labelColor), fontWeight: 600, marginBottom: 8 }}>
          {String(settings.label)}
        </div>
        <div style={{ fontSize, fontWeight: 700, color: String(settings.textColor) }}>{String(settings.question)}</div>
        <div
          style={{
            marginTop: fontSize * 0.7,
            background: String(settings.inputColor),
            borderRadius: 999,
            padding: `${fontSize * 0.35}px ${fontSize * 0.6}px`,
            fontSize: fontSize * 0.55,
            color: String(settings.placeholderColor),
          }}
        >
          {String(settings.placeholder)}
        </div>
      </div>
    </div>
  );
}

export const questionBoxTemplate: MotionTemplate = {
  id: "question-box",
  name: "Question Box",
  category: "social",
  description: "A rounded question sticker card pops in with a label, question, and reply field — story-style.",
  tags: ["question", "sticker", "social", "story", "card"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "label", label: "Label", type: "text", group: "Text", default: "ASK ME ANYTHING" },
    { key: "question", label: "Question", type: "text", group: "Text", default: "What should I build next?" },
    { key: "placeholder", label: "Reply placeholder", type: "text", group: "Text", default: "Type your answer..." },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 26, min: 16, max: 48, step: 1 },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "textColor", label: "Question color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "placeholderColor", label: "Placeholder color", type: "color", group: "Style", default: "rgba(11,12,15,0.5)" },
    { key: "cardColor", label: "Card color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "inputColor", label: "Input color", type: "color", group: "Style", default: "rgba(11,12,15,0.08)" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: QuestionBoxComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const w = Math.min(size.width * 0.85, 360);
    const h = fontSize * 4.2;
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    const left = cx - w / 2;
    const top = cy - h / 2;
    ctx.fillStyle = String(settings.cardColor);
    roundRect(ctx, left, top, w, h, 20);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = String(settings.labelColor);
    ctx.font = `600 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
    ctx.fillText(String(settings.label), cx, top + fontSize * 0.9);

    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.fillText(String(settings.question), cx, top + fontSize * 2, w * 0.85);

    const pillY = top + h - fontSize * 0.9;
    const pillH = fontSize * 0.9;
    ctx.fillStyle = String(settings.inputColor);
    roundRect(ctx, left + fontSize, pillY - pillH / 2, w - fontSize * 2, pillH, pillH / 2);
    ctx.fill();
    ctx.fillStyle = String(settings.placeholderColor);
    ctx.font = `400 ${fontSize * 0.55}px Inter, system-ui, sans-serif`;
    ctx.fillText(String(settings.placeholder), cx, pillY);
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
