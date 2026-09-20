import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function MeasurementLineComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const startX = Number(settings.startX);
  const endX = Number(settings.endX);
  const y = Number(settings.y);
  const currentEndX = startX + (endX - startX) * progress;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <line x1={startX} y1={y - 2} x2={startX} y2={y + 2} stroke={String(settings.color)} strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
        <line x1={startX} y1={y} x2={currentEndX} y2={y} stroke={String(settings.color)} strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
        {progress > 0.95 && <line x1={endX} y1={y - 2} x2={endX} y2={y + 2} stroke={String(settings.color)} strokeWidth={0.4} vectorEffect="non-scaling-stroke" />}
      </svg>
      {progress > 0.9 && (
        <div
          style={{
            position: "absolute",
            left: `${(startX + endX) / 2}%`,
            top: `${y}%`,
            transform: "translate(-50%, -140%)",
            fontSize: Number(settings.fontSize),
            color: String(settings.color),
            fontWeight: 600,
            opacity: (progress - 0.9) / 0.1,
          }}
        >
          {String(settings.label)}
        </div>
      )}
    </div>
  );
}

export const measurementLineTemplate: MotionTemplate = {
  id: "measurement-line",
  name: "Measurement Line",
  category: "callouts",
  description: "A dimension line with end caps draws between two points, then a distance label fades in above it.",
  tags: ["measurement", "dimension", "callout", "distance", "technical"],
  style: ["Minimal", "Digital", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "label", label: "Label", type: "text", group: "Text", default: "2.4 m" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 24, min: 12, max: 48, step: 1 },
    { key: "color", label: "Line color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "startX", label: "Start X %", type: "slider", group: "Style", default: 25, min: 0, max: 100, step: 1 },
    { key: "endX", label: "End X %", type: "slider", group: "Style", default: 75, min: 0, max: 100, step: 1 },
    { key: "y", label: "Y %", type: "slider", group: "Style", default: 60, min: 0, max: 100, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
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
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: MeasurementLineComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const startX = (Number(settings.startX) / 100) * size.width;
    const endX = (Number(settings.endX) / 100) * size.width;
    const y = (Number(settings.y) / 100) * size.height;
    const currentEndX = startX + (endX - startX) * progress;
    const capH = size.height * 0.02;

    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, y - capH);
    ctx.lineTo(startX, y + capH);
    ctx.moveTo(startX, y);
    ctx.lineTo(currentEndX, y);
    if (progress > 0.95) {
      ctx.moveTo(endX, y - capH);
      ctx.lineTo(endX, y + capH);
    }
    ctx.stroke();

    if (progress > 0.9) {
      ctx.globalAlpha = (progress - 0.9) / 0.1;
      ctx.fillStyle = String(settings.color);
      ctx.font = `600 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(settings.label), (startX + endX) / 2, y - capH * 6);
    }
    ctx.restore();
  },
};
