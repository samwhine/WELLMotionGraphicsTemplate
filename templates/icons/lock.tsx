import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const SHACKLE_TRACK: Track = {
  property: "y",
  keyframes: [
    { time: 0, value: -6 },
    { time: 0.6, value: 0, easing: "cubicOut" },
    { time: 1, value: 0 },
  ],
};
const BODY_TRACK: Track = {
  property: "opacity",
  keyframes: [
    { time: 0, value: 0 },
    { time: 0.3, value: 1, easing: "linear" },
  ],
};

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return {
    shackle: makeClip("lock-shackle", duration, [SHACKLE_TRACK], delay),
    body: makeClip("lock-body", duration, [BODY_TRACK], delay),
  };
}

function LockComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <g ref={bind("lock-shackle")}>
          <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke={String(settings.color)} strokeWidth={2} strokeLinecap="round" fill="none" />
        </g>
        <g ref={bind("lock-body")}>
          <rect x={5} y={10} width={14} height={10} rx={2} fill={String(settings.color)} fillOpacity={0.18} stroke={String(settings.color)} strokeWidth={2} />
          <circle cx={12} cy={15} r={1.6} fill={String(settings.color)} />
        </g>
      </svg>
    </div>
  );
}

export const lockTemplate: MotionTemplate = {
  id: "lock-icon",
  name: "Lock",
  category: "icons",
  description: "A shackle drops and clicks shut over the lock body — for secure, private, or locked states.",
  tags: ["lock", "security", "icon", "ui", "private"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { shackle, body } = buildClips(settings);
    return { clips: [shackle, body], totalDuration: (shackle.delay ?? 0) + shackle.duration + 0.3 };
  },
  Component: LockComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { shackle, body } = buildClips(settings);
    const sf = sampleClip(shackle, t);
    const bf = sampleClip(body, t);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";

    ctx.save();
    ctx.translate(0, Number(sf.y ?? 0));
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(8, 7);
    ctx.arc(12, 7, 4, Math.PI, 0);
    ctx.lineTo(16, 10);
    ctx.stroke();
    ctx.restore();

    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = 0.18 * Number(bf.opacity ?? 1);
    roundRect(ctx, 5, 10, 14, 10, 2);
    ctx.fill();
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    roundRect(ctx, 5, 10, 14, 10, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 15, 1.6, 0, Math.PI * 2);
    ctx.fill();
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
