import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function EditPencilComponent({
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
  const pencilProgress = Math.max(0, Math.min(1, (progress - 0.3) / 0.7));

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M4 20h6" pathLength={100} stroke={String(settings.lineColor)} strokeWidth={2} strokeLinecap="round" style={{ strokeDasharray: 100, strokeDashoffset: 100 - lineProgress * 100 }} />
        <g
          style={{
            opacity: pencilProgress,
            transform: `translate(${(1 - pencilProgress) * 6}px, ${(1 - pencilProgress) * -6}px)`,
          }}
        >
          <path d="M15.5 4.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4L15.5 4.5z" fill={String(settings.color)} fillOpacity={0.15} stroke={String(settings.color)} strokeWidth={1.6} strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}

export const editPencilTemplate: MotionTemplate = {
  id: "edit-pencil",
  name: "Edit",
  category: "icons",
  description: "A short line draws first, then a pencil slides in to touch its tip — for edit and rename actions.",
  tags: ["edit", "pencil", "icon", "rename", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Pencil color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "lineColor", label: "Line color", type: "color", group: "Style", default: "#9AA0AC" },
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
  Component: EditPencilComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size) / 24;
    const lineProgress = Math.min(1, progress / 0.6);
    const pencilProgress = Math.max(0, Math.min(1, (progress - 0.3) / 0.7));
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);

    ctx.strokeStyle = String(settings.lineColor);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(4, 20);
    ctx.lineTo(4 + 6 * lineProgress, 20);
    ctx.stroke();

    if (pencilProgress > 0.01) {
      ctx.save();
      ctx.globalAlpha = pencilProgress;
      ctx.translate((1 - pencilProgress) * 6, (1 - pencilProgress) * -6);
      ctx.fillStyle = String(settings.color);
      ctx.globalAlpha = pencilProgress * 0.15;
      ctx.fill(new Path2D("M15.5 4.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4L15.5 4.5z"));
      ctx.globalAlpha = pencilProgress;
      ctx.strokeStyle = String(settings.color);
      ctx.lineWidth = 1.6;
      ctx.lineJoin = "round";
      ctx.stroke(new Path2D("M15.5 4.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4L15.5 4.5z"));
      ctx.restore();
    }
    ctx.restore();
  },
};
