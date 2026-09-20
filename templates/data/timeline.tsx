import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function TimelineComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const thickness = Number(settings.thickness);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden px-14">
      <div className="relative w-full" style={{ height: thickness, borderRadius: thickness / 2, background: String(settings.trackColor) }}>
        <div style={{ width: `${progress * 100}%`, height: "100%", borderRadius: thickness / 2, background: String(settings.fillColor) }} />
        <div
          className="absolute top-1/2 rounded-full"
          style={{
            left: `${progress * 100}%`,
            width: thickness * 2.2,
            height: thickness * 2.2,
            background: String(settings.fillColor),
            transform: "translate(-50%, -50%)",
            boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
          }}
        />
      </div>
      <div className="flex w-full justify-between" style={{ fontSize: thickness * 1.2, color: String(settings.labelColor) }}>
        <span>{String(settings.startLabel)}</span>
        <span>{String(settings.endLabel)}</span>
      </div>
    </div>
  );
}

export const timelineTemplate: MotionTemplate = {
  id: "timeline",
  name: "Timeline",
  category: "data",
  description: "A horizontal timeline fills with a moving playhead — for progress, playback, or process trackers.",
  tags: ["timeline", "progress", "data", "playhead", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "startLabel", label: "Start label", type: "text", group: "Text", default: "Start" },
    { key: "endLabel", label: "End label", type: "text", group: "Text", default: "Finish" },
    { key: "trackColor", label: "Track color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "fillColor", label: "Fill color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 8, min: 4, max: 20, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1.4, min: 0.5, max: 3, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "linear",
      advanced: true,
      options: [
        { label: "Linear", value: "linear" },
        { label: "Cubic Out", value: "cubicOut" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: TimelineComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const thickness = Number(settings.thickness);
    const w = size.width * 0.72;
    const x = (size.width - w) / 2;
    const y = size.height / 2 - thickness / 2;

    ctx.save();
    ctx.fillStyle = String(settings.trackColor);
    roundRect(ctx, x, y, w, thickness, thickness / 2);
    ctx.fill();
    ctx.fillStyle = String(settings.fillColor);
    roundRect(ctx, x, y, w * progress, thickness, thickness / 2);
    ctx.fill();

    const px = x + w * progress;
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(px, y + thickness / 2, thickness * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "transparent";

    ctx.font = `400 ${thickness * 1.2}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.labelColor);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(String(settings.startLabel), x, y + thickness * 3);
    ctx.textAlign = "right";
    ctx.fillText(String(settings.endLabel), x + w, y + thickness * 3);
    ctx.restore();
  },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, h / 2, Math.max(w, 0.001) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
