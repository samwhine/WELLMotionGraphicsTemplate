import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

const START_ANGLE = 135;
const SWEEP = 270;

function SpeedometerComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const target = Number(settings.value) / 100;
  const needleAngle = START_ANGLE + progress * target * SWEEP;
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 100 100">
        <path
          d={arcPath(50, 50, 40, START_ANGLE, START_ANGLE + SWEEP)}
          fill="none"
          stroke={String(settings.trackColor)}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <path
          d={arcPath(50, 50, 40, START_ANGLE, needleAngle)}
          fill="none"
          stroke={String(settings.fillColor)}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <line
          x1={50}
          y1={50}
          x2={50 + Math.cos((needleAngle * Math.PI) / 180) * 30}
          y2={50 + Math.sin((needleAngle * Math.PI) / 180) * 30}
          stroke={String(settings.needleColor)}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <circle cx={50} cy={50} r={4} fill={String(settings.needleColor)} />
        <text x={50} y={72} textAnchor="middle" fontSize={12} fontWeight={700} fill={String(settings.fillColor)}>
          {Math.round(progress * Number(settings.value))}
        </text>
      </svg>
    </div>
  );
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}
function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export const speedometerTemplate: MotionTemplate = {
  id: "speedometer",
  name: "Speedometer",
  category: "data",
  description: "A gauge needle sweeps up to a target value along an arc — for scores, speed, and ratings.",
  tags: ["speedometer", "gauge", "data", "meter", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "value", label: "Target value", type: "slider", group: "Text", default: 72, min: 0, max: 100, step: 1 },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 220, min: 100, max: 440, step: 10 },
    { key: "trackColor", label: "Track color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "fillColor", label: "Fill color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "needleColor", label: "Needle color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.3, max: 2.5, step: 0.1 },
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
  Component: SpeedometerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const target = Number(settings.value) / 100;
    const needleAngle = START_ANGLE + progress * target * SWEEP;
    const s = Number(settings.size) / 100;
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.save();
    ctx.translate(cx - 50 * s, cy - 50 * s);
    ctx.scale(s, s);
    ctx.lineCap = "round";
    ctx.lineWidth = 8;
    ctx.strokeStyle = String(settings.trackColor);
    drawArc(ctx, 50, 50, 40, START_ANGLE, START_ANGLE + SWEEP);
    ctx.strokeStyle = String(settings.fillColor);
    drawArc(ctx, 50, 50, 40, START_ANGLE, needleAngle);

    ctx.strokeStyle = String(settings.needleColor);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(50, 50);
    ctx.lineTo(50 + Math.cos((needleAngle * Math.PI) / 180) * 30, 50 + Math.sin((needleAngle * Math.PI) / 180) * 30);
    ctx.stroke();
    ctx.fillStyle = String(settings.needleColor);
    ctx.beginPath();
    ctx.arc(50, 50, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = String(settings.fillColor);
    ctx.font = "700 12px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(Math.round(progress * Number(settings.value))), 50, 76);
    ctx.restore();
  },
};

function drawArc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, (startDeg * Math.PI) / 180, (endDeg * Math.PI) / 180);
  ctx.stroke();
}
