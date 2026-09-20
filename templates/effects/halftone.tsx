import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function HalftoneComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const pulse = 0.85 + 0.15 * Math.sin(currentTime * speed);
  const dotSize = Number(settings.dotSize);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(${String(settings.dotColor)} ${dotSize * pulse}px, transparent ${dotSize * pulse}px)`,
          backgroundSize: `${dotSize * 4}px ${dotSize * 4}px`,
          opacity: Number(settings.opacity),
        }}
      />
    </div>
  );
}

export const halftoneTemplate: MotionTemplate = {
  id: "halftone",
  name: "Halftone",
  category: "effects",
  description: "A comic-print halftone dot pattern gently pulses over the frame — a bold, graphic print texture.",
  tags: ["halftone", "dots", "print", "effect", "comic", "loop"],
  style: ["Digital", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "dotColor", label: "Dot color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "dotSize", label: "Dot size", type: "slider", group: "Style", default: 3, min: 1, max: 8, step: 0.5 },
    { key: "opacity", label: "Opacity", type: "slider", group: "Style", default: 0.5, min: 0.1, max: 1, step: 0.05 },
    { key: "speed", label: "Pulse speed", type: "slider", group: "Animation", default: 2, min: 0.5, max: 5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 2;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: HalftoneComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const pulse = 0.85 + 0.15 * Math.sin(t * speed);
    const dotSize = Number(settings.dotSize);
    const spacing = dotSize * 4;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = Number(settings.opacity);
    ctx.fillStyle = String(settings.dotColor);
    for (let y = spacing / 2; y < size.height; y += spacing) {
      for (let x = spacing / 2; x < size.width; x += spacing) {
        ctx.beginPath();
        ctx.arc(x, y, dotSize * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  },
};
