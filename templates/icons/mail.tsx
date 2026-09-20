import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("mail-icon", duration, [track("scale", 0, 1, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function MailComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg ref={bind("mail-icon")} width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x={3} y={5} width={18} height={14} rx={2} fill={String(settings.color)} fillOpacity={0.12} stroke={String(settings.color)} strokeWidth={1.6} />
        <path d="M3.5 6.5L12 13l8.5-6.5" stroke={String(settings.color)} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    </div>
  );
}

export const mailTemplate: MotionTemplate = {
  id: "mail-icon",
  name: "Mail",
  category: "icons",
  description: "An envelope pops in with a light settle — for email, invites, and messaging cues.",
  tags: ["mail", "email", "icon", "ui", "message"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: MailComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale * s, scale * s);
    ctx.translate(-12, -12);
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = opacity * 0.12;
    roundRect(ctx, 3, 5, 18, 14, 2);
    ctx.fill();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    roundRect(ctx, 3, 5, 18, 14, 2);
    ctx.stroke();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(3.5, 6.5);
    ctx.lineTo(12, 13);
    ctx.lineTo(20.5, 6.5);
    ctx.stroke();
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
