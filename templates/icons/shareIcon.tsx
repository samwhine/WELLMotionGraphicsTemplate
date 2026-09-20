import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function ShareIconComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const size = Number(settings.size);
  const lineProgress = Math.min(1, progress / 0.6);
  const nodeProgress = Math.max(0, Math.min(1, (progress - 0.4) / 0.6));

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M8 12l8-5M8 12l8 5" pathLength={100} stroke={String(settings.color)} strokeWidth={1.8} strokeLinecap="round" style={{ strokeDasharray: 100, strokeDashoffset: 100 - lineProgress * 100 }} />
        <circle cx={6} cy={12} r={2.5} fill={String(settings.color)} style={{ transform: `scale(${nodeProgress})`, transformOrigin: "6px 12px" }} />
        <circle cx={18} cy={6} r={2.5} fill={String(settings.color)} style={{ transform: `scale(${nodeProgress})`, transformOrigin: "18px 6px" }} />
        <circle cx={18} cy={18} r={2.5} fill={String(settings.color)} style={{ transform: `scale(${nodeProgress})`, transformOrigin: "18px 18px" }} />
      </svg>
    </div>
  );
}

export const shareIconTemplate: MotionTemplate = {
  id: "share-icon",
  name: "Share",
  category: "icons",
  description: "Connecting lines draw between three nodes that pop in — for share, distribute, and network actions.",
  tags: ["share", "network", "icon", "connect", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.3, max: 1.2, step: 0.05 },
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
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: ShareIconComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size) / 24;
    const lineProgress = Math.min(1, progress / 0.6);
    const nodeProgress = Math.max(0, Math.min(1, (progress - 0.4) / 0.6));
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    const seg1 = Math.min(1, lineProgress * 2);
    ctx.moveTo(8, 12);
    ctx.lineTo(8 + (16 - 8) * seg1, 12 + (7 - 12) * seg1);
    if (lineProgress > 0.5) {
      const seg2 = (lineProgress - 0.5) * 2;
      ctx.moveTo(8, 12);
      ctx.lineTo(8 + (16 - 8) * seg2, 12 + (17 - 12) * seg2);
    }
    ctx.stroke();

    if (nodeProgress > 0.01) {
      ctx.fillStyle = String(settings.color);
      [
        [6, 12],
        [18, 6],
        [18, 18],
      ].forEach(([nx, ny]) => {
        ctx.beginPath();
        ctx.arc(nx!, ny!, 2.5 * nodeProgress, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  },
};
