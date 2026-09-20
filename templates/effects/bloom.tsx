import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function BloomComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const pulse = (Math.sin(currentTime * speed) + 1) / 2;
  const blur = Number(settings.minBlur) + (Number(settings.maxBlur) - Number(settings.minBlur)) * pulse;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        style={{
          position: "absolute",
          fontSize: Number(settings.fontSize),
          fontWeight: 800,
          color: String(settings.color),
          filter: `blur(${blur}px)`,
          opacity: 0.8,
        }}
      >
        {String(settings.text)}
      </div>
      <div style={{ position: "relative", fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const bloomTemplate: MotionTemplate = {
  id: "bloom-effect",
  name: "Bloom",
  category: "effects",
  description: "A soft, glowing bloom breathes behind sharp text — an additive, dreamy light effect.",
  tags: ["bloom", "glow", "effect", "loop", "light"],
  style: ["Cinematic", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "GLOW" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#FFFFFF" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "minBlur", label: "Min bloom", type: "slider", group: "Animation", default: 8, min: 2, max: 20, step: 1 },
    { key: "maxBlur", label: "Max bloom", type: "slider", group: "Animation", default: 26, min: 10, max: 50, step: 1 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 2, min: 0.5, max: 5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 2;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: BloomComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const pulse = (Math.sin(t * speed) + 1) / 2;
    const blur = Number(settings.minBlur) + (Number(settings.maxBlur) - Number(settings.minBlur)) * pulse;
    const text = String(settings.text);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = 0.8;
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = String(settings.color);
    ctx.fillText(text, size.width / 2, size.height / 2);
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    ctx.fillText(text, size.width / 2, size.height / 2);
    ctx.restore();
  },
};
