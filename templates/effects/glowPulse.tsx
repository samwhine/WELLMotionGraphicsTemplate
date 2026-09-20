import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function GlowPulseComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const minBlur = Number(settings.minBlur);
  const maxBlur = Number(settings.maxBlur);
  const pulse = (Math.sin(currentTime * speed) + 1) / 2; // 0..1
  const blur = minBlur + (maxBlur - minBlur) * pulse;
  const opacity = 0.5 + 0.5 * pulse;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        style={{
          fontSize: Number(settings.fontSize),
          fontWeight: 700,
          color: String(settings.color),
          filter: `drop-shadow(0 0 ${blur}px ${String(settings.glowColor)})`,
          opacity,
        }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const glowPulseTemplate: MotionTemplate = {
  id: "glow-pulse",
  name: "Glow Pulse",
  category: "effects",
  description: "A soft glow behind the content breathes in and out on a loop — subtle ambient emphasis.",
  tags: ["glow", "pulse", "effect", "loop", "ambient"],
  style: ["Cinematic", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "LIVE" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "glowColor", label: "Glow color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "minBlur", label: "Min glow", type: "slider", group: "Animation", default: 6, min: 0, max: 30, step: 1 },
    { key: "maxBlur", label: "Max glow", type: "slider", group: "Animation", default: 24, min: 6, max: 60, step: 1 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 2.5, min: 0.5, max: 6, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 2.5;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: GlowPulseComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const minBlur = Number(settings.minBlur);
    const maxBlur = Number(settings.maxBlur);
    const pulse = (Math.sin(t * speed) + 1) / 2;
    const blur = minBlur + (maxBlur - minBlur) * pulse;
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.5 * pulse;
    ctx.shadowColor = String(settings.glowColor);
    ctx.shadowBlur = blur;
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);
    ctx.restore();
  },
};
