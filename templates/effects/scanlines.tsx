import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function ScanlinesComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const duration = Number(settings.duration);
  const progress = (currentTime % duration) / duration; // 0..1, loops
  const lineSpacing = Number(settings.spacing);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `repeating-linear-gradient(to bottom, rgba(0,0,0,0.35) 0px, rgba(0,0,0,0.35) 1px, transparent 1px, transparent ${lineSpacing}px)`,
        }}
      />
      <div
        className="absolute left-0 right-0"
        style={{
          top: `${progress * 100}%`,
          height: "6%",
          background: `linear-gradient(to bottom, transparent, ${String(settings.scanColor)}, transparent)`,
          opacity: Number(settings.intensity),
        }}
      />
    </div>
  );
}

export const scanlinesTemplate: MotionTemplate = {
  id: "scanlines",
  name: "Scanlines",
  category: "effects",
  description: "Repeating CRT scanlines with a bright band sweeping down the frame on a loop.",
  tags: ["scanlines", "crt", "vhs", "retro", "effect"],
  style: ["Retro", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Preview background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "scanColor", label: "Scanline color", type: "color", group: "Style", default: "#8FFFA0" },
    { key: "spacing", label: "Line spacing", type: "slider", group: "Style", default: 4, min: 2, max: 10, step: 1 },
    { key: "intensity", label: "Sweep intensity", type: "slider", group: "Style", default: 0.5, min: 0.1, max: 1, step: 0.05 },
    { key: "duration", label: "Sweep duration", type: "slider", group: "Animation", default: 1.5, min: 0.5, max: 4, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 1.5;
    return { clips: [], totalDuration: duration };
  },
  Component: ScanlinesComponent,
  drawFrame: (ctx, settings, t, size) => {
    const duration = Number(settings.duration);
    const progress = (t % duration) / duration;
    const spacing = Number(settings.spacing);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1;
    for (let y = 0; y < size.height; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size.width, y);
      ctx.stroke();
    }
    const bandY = progress * size.height;
    const bandH = size.height * 0.06;
    const gradient = ctx.createLinearGradient(0, bandY - bandH / 2, 0, bandY + bandH / 2);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(0.5, String(settings.scanColor));
    gradient.addColorStop(1, "transparent");
    ctx.globalAlpha = Number(settings.intensity);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, bandY - bandH / 2, size.width, bandH);
    ctx.restore();
  },
};
