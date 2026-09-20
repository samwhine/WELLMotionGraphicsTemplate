import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function tapFrame(seconds: number, period: number) {
  const cycle = seconds % period;
  const tapAt = period * 0.5;
  let scale = 1;
  let y = 0;
  if (cycle < tapAt) {
    const p = getEasing("cubicIn")(cycle / tapAt);
    y = -14 * (1 - p);
    scale = 1;
  } else {
    const p = getEasing("cubicOut")((cycle - tapAt) / (period - tapAt));
    y = 0;
    scale = 1 - Math.sin(p * Math.PI) * 0.15;
  }
  const rippleP = cycle < tapAt ? 0 : (cycle - tapAt) / (period - tapAt);
  return { y, scale, rippleScale: 0.3 + rippleP * 1.2, rippleOpacity: 1 - rippleP };
}

function PointerComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const period = Number(settings.period);
  const frame = tapFrame(currentTime, period);
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className="relative" style={{ width: size, height: size }}>
        <div
          className="absolute left-1/2 top-1/2 rounded-full"
          style={{
            width: size * 0.6,
            height: size * 0.6,
            border: `2px solid ${String(settings.color)}`,
            transform: `translate(-50%, -50%) scale(${frame.rippleScale})`,
            opacity: frame.rippleOpacity,
          }}
        />
        <svg
          width={size * 0.5}
          height={size * 0.5}
          viewBox="0 0 24 24"
          fill={String(settings.color)}
          style={{ position: "absolute", left: "50%", top: "50%", transform: `translate(-50%, -50%) translateY(${frame.y}px) scale(${frame.scale})` }}
        >
          <path d="M8 3a1 1 0 0 1 2 0v7l1.3-1a2 2 0 0 1 2.9.4l3 4.3a2 2 0 0 1 .3 1.1v3.2a2 2 0 0 1-2 2H10a2 2 0 0 1-1.7-1L5 14l1.5-1.2a1.2 1.2 0 0 1 1.4 0L8 13V3z" />
        </svg>
      </div>
    </div>
  );
}

export const pointerTemplate: MotionTemplate = {
  id: "pointer-tap",
  name: "Pointer",
  category: "callouts",
  description: "A hand cursor taps down with a ripple, looping — for showing where and what to click.",
  tags: ["pointer", "cursor", "tap", "callout", "click", "loop"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 60, max: 260, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "period", label: "Tap interval", type: "slider", group: "Animation", default: 1.2, min: 0.6, max: 2.5, step: 0.1 },
  ],
  render: (settings) => {
    const period = Number(settings.period) || 1.2;
    return { clips: [], totalDuration: period };
  },
  Component: PointerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const period = Number(settings.period);
    const frame = tapFrame(t, period);
    const s = Number(settings.size);
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.save();
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.globalAlpha = frame.rippleOpacity;
    ctx.beginPath();
    ctx.arc(cx, cy, (s * 0.3 * frame.rippleScale), 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    const scale = (s * 0.5 * frame.scale) / 24;
    ctx.translate(cx, cy + frame.y);
    ctx.scale(scale, scale);
    ctx.translate(-12, -12);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M8 3a1 1 0 0 1 2 0v7l1.3-1a2 2 0 0 1 2.9.4l3 4.3a2 2 0 0 1 .3 1.1v3.2a2 2 0 0 1-2 2H10a2 2 0 0 1-1.7-1L5 14l1.5-1.2a1.2 1.2 0 0 1 1.4 0L8 13V3z"));
    ctx.restore();
  },
};
