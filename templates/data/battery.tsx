import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function BatteryComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const target = Number(settings.level);
  const fill = progress * target;
  const size = Number(settings.size);
  const low = fill < 20;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className="flex items-center gap-3">
        <div style={{ position: "relative", width: size, height: size * 0.45, border: `2px solid ${String(settings.color)}`, borderRadius: 4 }}>
          <div
            className="absolute inset-y-0.5 left-0.5"
            style={{ width: `${Math.max(0, fill - 2)}%`, background: low ? String(settings.lowColor) : String(settings.color), borderRadius: 2 }}
          />
          <div style={{ position: "absolute", right: -6, top: "30%", width: 4, height: "40%", background: String(settings.color), borderRadius: 1 }} />
        </div>
        {Boolean(settings.showLabel) && (
          <span style={{ fontSize: size * 0.35, fontWeight: 600, color: String(settings.color) }}>{Math.round(fill)}%</span>
        )}
      </div>
    </div>
  );
}

export const batteryTemplate: MotionTemplate = {
  id: "battery",
  name: "Battery",
  category: "data",
  description: "A battery icon fills up to a target level, turning red when low — for charge and status displays.",
  tags: ["battery", "data", "ui", "charge", "status"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "level", label: "Target %", type: "slider", group: "Text", default: 72, min: 0, max: 100, step: 1 },
    { key: "showLabel", label: "Show label", type: "toggle", group: "Text", default: true },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 100, min: 50, max: 220, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "lowColor", label: "Low color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.3, max: 2, step: 0.1 },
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
  Component: BatteryComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const target = Number(settings.level);
    const fill = progress * target;
    const s = Number(settings.size);
    const low = fill < 20;
    const bw = s;
    const bh = s * 0.45;
    const cx = size.width / 2;
    const cy = size.height / 2;
    const x = cx - bw / 2 - 3;
    const y = cy - bh / 2;

    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, bw, bh, 4);
    ctx.stroke();
    ctx.fillStyle = String(settings.color);
    ctx.fillRect(x + bw + 1, y + bh * 0.3, 4, bh * 0.4);

    ctx.fillStyle = low ? String(settings.lowColor) : String(settings.color);
    const fillW = Math.max(0, (fill / 100) * (bw - 4));
    roundRect(ctx, x + 2, y + 2, fillW, bh - 4, 2);
    ctx.fill();

    if (settings.showLabel) {
      ctx.fillStyle = String(settings.color);
      ctx.font = `600 ${s * 0.35}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`${Math.round(fill)}%`, x + bw + 16, cy);
    }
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
