import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const BODY_TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 0.7 }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.3, value: 1, easing: "linear" }] },
];
const DATE_TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 0 }, { time: 0.7, value: 1.15, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
];

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return {
    body: makeClip("calendar-body", duration * 0.6, BODY_TRACKS, delay),
    date: makeClip("calendar-date", duration * 0.6, DATE_TRACKS, delay + duration * 0.4),
  };
}

function CalendarComponent({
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
        <g ref={bind("calendar-body")}>
          <rect x={3} y={5} width={18} height={16} rx={2} fill={String(settings.color)} fillOpacity={0.1} stroke={String(settings.color)} strokeWidth={1.6} />
          <path d="M3 9h18M8 3v4M16 3v4" stroke={String(settings.color)} strokeWidth={1.6} strokeLinecap="round" />
        </g>
        <g ref={bind("calendar-date")}>
          <text x={12} y={16.5} textAnchor="middle" fontSize={9} fontWeight={700} fill={String(settings.color)}>
            {String(settings.date)}
          </text>
        </g>
      </svg>
    </div>
  );
}

export const calendarTemplate: MotionTemplate = {
  id: "calendar-icon",
  name: "Calendar",
  category: "icons",
  description: "A calendar frame draws in, then a date number pops onto it — for events, dates, and schedules.",
  tags: ["calendar", "date", "icon", "event", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "date", label: "Date number", type: "text", group: "Text", default: "15" },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.3, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { body, date } = buildClips(settings);
    return { clips: [body, date], totalDuration: (date.delay ?? 0) + date.duration + 0.3 };
  },
  Component: CalendarComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { body, date } = buildClips(settings);
    const bf = sampleClip(body, t);
    const df = sampleClip(date, t);
    const s = Number(settings.size) / 24;
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.save();
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.translate(cx, cy);
    ctx.scale(Number(bf.scale ?? 1) * s, Number(bf.scale ?? 1) * s);
    ctx.translate(-12, -12);
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = Number(bf.opacity ?? 1) * 0.1;
    roundRect(ctx, 3, 5, 18, 16, 2);
    ctx.fill();
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    roundRect(ctx, 3, 5, 18, 16, 2);
    ctx.stroke();
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(3, 9);
    ctx.lineTo(21, 9);
    ctx.moveTo(8, 3);
    ctx.lineTo(8, 7);
    ctx.moveTo(16, 3);
    ctx.lineTo(16, 7);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = Number(df.opacity ?? 1);
    ctx.translate(cx, cy + 2 * s);
    ctx.scale(Number(df.scale ?? 1) * s, Number(df.scale ?? 1) * s);
    ctx.fillStyle = String(settings.color);
    ctx.font = "700 9px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.date), 0, 0);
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
