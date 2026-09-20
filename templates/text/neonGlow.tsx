import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function neonOpacity(seconds: number, flickerEnd: number) {
  if (seconds > flickerEnd) return 1;
  const points = [0, 0.15, 0.2, 0.35, 0.4, 0.55, 0.65, 1];
  const idx = Math.floor((seconds / flickerEnd) * (points.length - 1));
  return points[Math.min(points.length - 1, idx)] ?? 1;
}

function NeonGlowComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const flickerEnd = Number(settings.flickerDuration);
  const opacity = neonOpacity(currentTime, flickerEnd);
  const color = String(settings.color);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10" style={{ background: String(settings.backgroundColor) }}>
      <div
        style={{
          fontSize: Number(settings.fontSize),
          fontWeight: 700,
          color,
          opacity,
          textShadow: `0 0 10px ${color}, 0 0 20px ${color}, 0 0 40px ${color}, 0 0 80px ${color}`,
        }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const neonGlowTemplate: MotionTemplate = {
  id: "neon-glow",
  name: "Neon Glow",
  category: "text",
  description: "Text flickers on like a neon sign coming to life, then holds a steady vivid glow.",
  tags: ["neon", "glow", "text", "flicker", "sign"],
  style: ["Retro", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "OPEN" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 72, min: 28, max: 180, step: 2 },
    { key: "color", label: "Neon color", type: "color", group: "Text", default: "#FF3B9A" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "flickerDuration", label: "Flicker length", type: "slider", group: "Animation", default: 1, min: 0.3, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const flickerEnd = Number(settings.flickerDuration);
    return { clips: [], totalDuration: flickerEnd + 0.6 };
  },
  Component: NeonGlowComponent,
  drawFrame: (ctx, settings, t, size) => {
    const flickerEnd = Number(settings.flickerDuration);
    const opacity = neonOpacity(t, flickerEnd);
    const color = String(settings.color);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
    ctx.shadowColor = color;
    ctx.shadowBlur = 40;
    ctx.fillStyle = color;
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);
    ctx.shadowBlur = 20;
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);
    ctx.restore();
  },
};
