import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function ringFrame(index: number, seconds: number, count: number, duration: number) {
  const stagger = duration / count;
  const local = (seconds - index * stagger + duration * 100) % duration;
  const progress = local / duration;
  return { scale: progress, opacity: 1 - progress };
}

function RippleComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.ringCount);
  const duration = Number(settings.duration);
  const maxSize = Number(settings.maxSize);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {Array.from({ length: count }, (_, i) => {
        const { scale, opacity } = ringFrame(i, currentTime, count, duration);
        return (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: maxSize,
              height: maxSize,
              border: `2px solid ${String(settings.color)}`,
              transform: `scale(${scale})`,
              opacity,
            }}
          />
        );
      })}
      <div className="absolute h-3 w-3 rounded-full" style={{ background: String(settings.color) }} />
    </div>
  );
}

export const rippleTemplate: MotionTemplate = {
  id: "ripple-effect",
  name: "Ripple",
  category: "effects",
  description: "Concentric rings expand outward from a center point and fade, looping — like a signal or water ripple.",
  tags: ["ripple", "rings", "effect", "loop", "pulse"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "color", label: "Ring color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "ringCount", label: "Ring count", type: "slider", group: "Style", default: 3, min: 1, max: 6, step: 1 },
    { key: "maxSize", label: "Max size", type: "slider", group: "Style", default: 300, min: 100, max: 600, step: 20 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 2, min: 0.8, max: 4, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 2;
    return { clips: [], totalDuration: duration };
  },
  Component: RippleComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.ringCount);
    const duration = Number(settings.duration);
    const maxSize = Number(settings.maxSize);
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    for (let i = 0; i < count; i++) {
      const { scale, opacity } = ringFrame(i, t, count, duration);
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.arc(cx, cy, (maxSize / 2) * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
