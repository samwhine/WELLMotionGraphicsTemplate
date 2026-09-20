import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function ringFrame(index: number, seconds: number, count: number, duration: number) {
  const stagger = duration / count;
  const local = (seconds - index * stagger + duration * 100) % duration;
  return local / duration;
}

function TunnelComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.ringCount);
  const duration = Number(settings.duration);
  const shape = String(settings.shape);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {Array.from({ length: count }, (_, i) => {
        const progress = ringFrame(i, currentTime, count, duration);
        const scale = progress * 3.5;
        const opacity = 1 - progress;
        return (
          <div
            key={i}
            className="absolute"
            style={{
              width: "60%",
              height: "60%",
              border: `2px solid ${String(settings.color)}`,
              borderRadius: shape === "circle" ? "50%" : 8,
              transform: `scale(${scale})`,
              opacity,
            }}
          />
        );
      })}
    </div>
  );
}

export const tunnelTemplate: MotionTemplate = {
  id: "tunnel-background",
  name: "Tunnel",
  category: "backgrounds",
  description: "Concentric shapes zoom outward continuously, creating a hypnotic tunnel-warp illusion.",
  tags: ["tunnel", "background", "loop", "warp", "zoom"],
  style: ["Digital", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "color", label: "Ring color", type: "color", group: "Style", default: "#5B8CFF" },
    {
      key: "shape",
      label: "Shape",
      type: "select",
      group: "Style",
      default: "circle",
      options: [
        { label: "Circle", value: "circle" },
        { label: "Square", value: "square" },
      ],
    },
    { key: "ringCount", label: "Ring count", type: "slider", group: "Style", default: 8, min: 4, max: 16, step: 1 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 2, min: 0.8, max: 4, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 2;
    return { clips: [], totalDuration: duration };
  },
  Component: TunnelComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.ringCount);
    const duration = Number(settings.duration);
    const shape = String(settings.shape);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const baseSize = Math.min(size.width, size.height) * 0.6;

    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    for (let i = 0; i < count; i++) {
      const progress = ringFrame(i, t, count, duration);
      const scale = progress * 3.5;
      const s = baseSize * scale;
      ctx.globalAlpha = 1 - progress;
      if (shape === "circle") {
        ctx.beginPath();
        ctx.arc(cx, cy, s / 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
      }
    }
    ctx.restore();
  },
};
