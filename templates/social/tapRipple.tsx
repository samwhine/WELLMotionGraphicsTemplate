import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function tapFrame(seconds: number, period: number) {
  const cycle = (seconds % period) / period;
  return { dotScale: 1 - cycle * 0.2, rippleScale: 0.3 + cycle * 1.4, rippleOpacity: 1 - cycle };
}

function TapRippleComponent({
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
            width: size * 0.5,
            height: size * 0.5,
            background: String(settings.color),
            transform: `translate(-50%, -50%) scale(${frame.rippleScale})`,
            opacity: frame.rippleOpacity * 0.4,
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 rounded-full"
          style={{ width: size * 0.28, height: size * 0.28, background: String(settings.color), transform: `translate(-50%, -50%) scale(${frame.dotScale})` }}
        />
      </div>
    </div>
  );
}

export const tapRippleTemplate: MotionTemplate = {
  id: "tap-ripple",
  name: "Tap",
  category: "social",
  description: "A dot pulses with an expanding ripple, looping — a simple 'tap here' indicator for interactive demos.",
  tags: ["tap", "click", "ripple", "social", "loop", "gesture"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 50, max: 260, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "period", label: "Interval", type: "slider", group: "Animation", default: 1.2, min: 0.5, max: 2.5, step: 0.1 },
  ],
  render: (settings) => {
    const period = Number(settings.period) || 1.2;
    return { clips: [], totalDuration: period };
  },
  Component: TapRippleComponent,
  drawFrame: (ctx, settings, t, size) => {
    const period = Number(settings.period);
    const frame = tapFrame(t, period);
    const s = Number(settings.size);
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.globalAlpha = frame.rippleOpacity * 0.4;
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.arc(cx, cy, (s * 0.25) * frame.rippleScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, (s * 0.14) * frame.dotScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
