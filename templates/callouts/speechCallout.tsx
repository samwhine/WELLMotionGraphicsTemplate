import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("speech-callout", duration, [track("scale", 0.5, 1, "backOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function SpeechCalloutComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-14">
      <div ref={bind("speech-callout")} style={{ position: "relative", transformOrigin: "bottom center" }}>
        <div
          style={{
            background: String(settings.bubbleColor),
            color: String(settings.textColor),
            fontSize,
            fontWeight: 700,
            padding: `${fontSize * 0.5}px ${fontSize * 0.8}px`,
            borderRadius: 16,
            maxWidth: 320,
            textAlign: "center",
          }}
        >
          {String(settings.text)}
        </div>
        <svg width={24} height={16} viewBox="0 0 24 16" style={{ position: "absolute", left: "50%", bottom: -14, transform: "translateX(-50%)" }}>
          <path d="M0 0 L12 16 L24 0 Z" fill={String(settings.bubbleColor)} />
        </svg>
      </div>
    </div>
  );
}

export const speechCalloutTemplate: MotionTemplate = {
  id: "speech-callout",
  name: "Speech Callout",
  category: "callouts",
  description: "A comic-style speech bubble with a pointer tail pops in with a bouncy overshoot — for commentary.",
  tags: ["speech", "callout", "bubble", "comic", "annotation"],
  style: ["Playful", "Hand-drawn"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "wait, what?!" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 26, min: 14, max: 48, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "bubbleColor", label: "Bubble color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: SpeechCalloutComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const text = String(settings.text);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const maxW = 320;
    const textW = Math.min(ctx.measureText(text).width, maxW);
    const padX = fontSize * 0.8;
    const padY = fontSize * 0.5;
    const w = textW + padX * 2;
    const h = fontSize + padY * 2;
    const cx = size.width / 2;
    const bottom = size.height / 2 + h / 2 + 14;

    ctx.translate(cx, bottom);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -bottom);
    const left = cx - w / 2;
    const top = bottom - h - 14;

    ctx.fillStyle = String(settings.bubbleColor);
    roundRect(ctx, left, top, w, h, 16);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 12, top + h);
    ctx.lineTo(cx, top + h + 14);
    ctx.lineTo(cx + 12, top + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, top + h / 2, maxW);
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
