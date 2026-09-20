import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function UnlockComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const swingAngle = -progress * 35;
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M8 10V7a4 4 0 0 1 8 0"
          stroke={String(settings.color)}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
          style={{ transformOrigin: "8px 10px", transform: `rotate(${swingAngle}deg)` }}
        />
        <rect x={5} y={10} width={14} height={10} rx={2} fill={String(settings.color)} fillOpacity={0.18} stroke={String(settings.color)} strokeWidth={2} />
        <circle cx={12} cy={15} r={1.6} fill={String(settings.color)} />
      </svg>
    </div>
  );
}

export const unlockTemplate: MotionTemplate = {
  id: "unlock-icon",
  name: "Unlock",
  category: "icons",
  description: "A padlock's shackle swings open — for unlocking, access granted, and unrestricted states.",
  tags: ["unlock", "security", "icon", "access", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicOut",
      advanced: true,
      options: [
        { label: "Cubic Out", value: "cubicOut" },
        { label: "Back Out", value: "backOut" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: UnlockComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const swingAngle = (-progress * 35 * Math.PI) / 180;
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";

    ctx.save();
    ctx.translate(8, 10);
    ctx.rotate(swingAngle);
    ctx.translate(-8, -10);
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(8, 7);
    ctx.arc(12, 7, 4, Math.PI, 0);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = 0.18;
    roundRect(ctx, 5, 10, 14, 10, 2);
    ctx.fill();
    ctx.globalAlpha = 1;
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
