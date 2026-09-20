import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("paper-slide", duration, [track("x", -260, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function PaperSlideComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        ref={bind("paper-slide")}
        style={{
          width: "60%",
          height: "70%",
          background: String(settings.paperColor),
          borderRadius: 8,
          boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
          padding: "8%",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ width: "70%", height: 14, background: String(settings.lineColor), borderRadius: 3 }} />
        <div style={{ width: "90%", height: 8, background: String(settings.lineColor), opacity: 0.5, borderRadius: 2 }} />
        <div style={{ width: "80%", height: 8, background: String(settings.lineColor), opacity: 0.5, borderRadius: 2 }} />
        <div style={{ width: "85%", height: 8, background: String(settings.lineColor), opacity: 0.5, borderRadius: 2 }} />
      </div>
    </div>
  );
}

export const paperSlideTemplate: MotionTemplate = {
  id: "paper-slide",
  name: "Paper Slide",
  category: "editorial",
  description: "A paper document card slides in from the side with a soft drop shadow — for document previews.",
  tags: ["paper", "document", "slide", "editorial", "card"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "paperColor", label: "Paper color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "lineColor", label: "Line color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.55, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: PaperSlideComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const x = Number(frame.x ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const w = size.width * 0.6;
    const h = size.height * 0.7;
    const left = size.width / 2 - w / 2 + x;
    const top = size.height / 2 - h / 2;
    const pad = w * 0.08;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = String(settings.paperColor);
    roundRect(ctx, left, top, w, h, 8);
    ctx.fill();
    ctx.shadowColor = "transparent";

    ctx.fillStyle = String(settings.lineColor);
    ctx.fillRect(left + pad, top + pad, w * 0.7, 14);
    ctx.globalAlpha = opacity * 0.5;
    ctx.fillRect(left + pad, top + pad + 30, w * 0.9, 8);
    ctx.fillRect(left + pad, top + pad + 50, w * 0.8, 8);
    ctx.fillRect(left + pad, top + pad + 70, w * 0.85, 8);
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
