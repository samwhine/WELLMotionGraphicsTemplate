import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function QuestionComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const ringProgress = Math.min(1, progress / 0.6);
  const markProgress = Math.max(0, Math.min(1, (progress - 0.55) / 0.45));
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle
          cx={12}
          cy={12}
          r={9.5}
          pathLength={100}
          stroke={String(settings.color)}
          strokeWidth={1.8}
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - ringProgress * 100 }}
        />
        <g style={{ opacity: markProgress, transform: `scale(${0.5 + markProgress * 0.5})`, transformOrigin: "12px 12px" }}>
          <path
            d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.35-1 .8-1 1.7"
            stroke={String(settings.color)}
            strokeWidth={1.8}
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={12} cy={16.5} r={1} fill={String(settings.color)} />
        </g>
      </svg>
    </div>
  );
}

export const questionTemplate: MotionTemplate = {
  id: "question-icon",
  name: "Question",
  category: "icons",
  description: "A circle draws itself, then a question mark pops in — for help, FAQs, and support cues.",
  tags: ["question", "icon", "help", "faq", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.55, min: 0.2, max: 1.1, step: 0.05 },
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
  Component: QuestionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const ringProgress = Math.min(1, progress / 0.6);
    const markProgress = Math.max(0, Math.min(1, (progress - 0.55) / 0.45));
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, -Math.PI / 2, -Math.PI / 2 + ringProgress * Math.PI * 2);
    ctx.stroke();
    if (markProgress > 0) {
      ctx.save();
      ctx.globalAlpha = markProgress;
      const sc = 0.5 + markProgress * 0.5;
      ctx.scale(sc, sc);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-2.5, -3);
      ctx.bezierCurveTo(-2.5, -5.2, -0.7, -5.5, 0.5, -4.7);
      ctx.bezierCurveTo(1.7, -3.9, 1.5, -2.7, 0.5, -2);
      ctx.bezierCurveTo(-0.2, -1.5, 0, -1, 0, -0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 4.5, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },
};
