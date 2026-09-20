import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function TrackingBoxComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const startX = Number(settings.startX);
  const startY = Number(settings.startY);
  const endX = Number(settings.endX);
  const endY = Number(settings.endY);
  const x = startX + (endX - startX) * progress;
  const y = startY + (endY - startY) * progress;
  const w = Number(settings.width);
  const h = Number(settings.height);
  const armLen = 10;

  const Corner = ({ sx, sy }: { sx: number; sy: number }) => (
    <path
      d={`M ${sx > 0 ? 0 : w} ${sy > 0 ? armLen : h - armLen} L ${sx > 0 ? 0 : w} ${sy > 0 ? 0 : h} L ${sx > 0 ? armLen : w - armLen} ${sy > 0 ? 0 : h}`}
      fill="none"
      stroke={String(settings.color)}
      strokeWidth={2}
      strokeLinecap="round"
    />
  );

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.textColor) }}>{String(settings.text)}</div>
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={{ position: "absolute", left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
      >
        <Corner sx={1} sy={1} />
        <Corner sx={-1} sy={1} />
        <Corner sx={1} sy={-1} />
        <Corner sx={-1} sy={-1} />
      </svg>
    </div>
  );
}

export const trackingBoxTemplate: MotionTemplate = {
  id: "tracking-box",
  name: "Tracking Box",
  category: "callouts",
  description: "A corner-bracket box glides from one point to another, like a camera or AI object tracker.",
  tags: ["tracking", "box", "callout", "ai", "detection"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Background text", type: "text", group: "Text", default: "object detected" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 32, min: 16, max: 64, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "color", label: "Box color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "width", label: "Box width (px)", type: "slider", group: "Style", default: 100, min: 40, max: 240, step: 10 },
    { key: "height", label: "Box height (px)", type: "slider", group: "Style", default: 100, min: 40, max: 240, step: 10 },
    { key: "startX", label: "Start X %", type: "slider", group: "Animation", default: 25, min: 0, max: 100, step: 1 },
    { key: "startY", label: "Start Y %", type: "slider", group: "Animation", default: 30, min: 0, max: 100, step: 1 },
    { key: "endX", label: "End X %", type: "slider", group: "Animation", default: 65, min: 0, max: 100, step: 1 },
    { key: "endY", label: "End Y %", type: "slider", group: "Animation", default: 60, min: 0, max: 100, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicInOut",
      advanced: true,
      options: [
        { label: "Cubic In Out", value: "cubicInOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: TrackingBoxComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2, size.width * 0.8);

    const startX = Number(settings.startX);
    const startY = Number(settings.startY);
    const endX = Number(settings.endX);
    const endY = Number(settings.endY);
    const px = ((startX + (endX - startX) * progress) / 100) * size.width;
    const py = ((startY + (endY - startY) * progress) / 100) * size.height;
    const w = Number(settings.width);
    const h = Number(settings.height);
    const left = px - w / 2;
    const top = py - h / 2;
    const armLen = 10;

    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    const corners: [number, number, number, number][] = [
      [left, top, 1, 1],
      [left + w, top, -1, 1],
      [left, top + h, 1, -1],
      [left + w, top + h, -1, -1],
    ];
    corners.forEach(([cx, cy, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * armLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * armLen, cy);
      ctx.stroke();
    });
    ctx.restore();
  },
};
