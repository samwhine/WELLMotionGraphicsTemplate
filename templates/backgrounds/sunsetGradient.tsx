import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function SunsetGradientComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const shift = Math.sin(currentTime * speed) * 20;

  return (
    <div
      className="h-full w-full"
      style={{
        background: `linear-gradient(180deg, hsl(${260 + shift}, 60%, 25%), hsl(${20 + shift}, 90%, 55%), hsl(${45 + shift}, 95%, 65%))`,
      }}
    />
  );
}

export const sunsetGradientTemplate: MotionTemplate = {
  id: "sunset-gradient",
  name: "Sunset Gradient",
  category: "backgrounds",
  description: "A warm vertical sunset gradient slowly shifts hue, looping — a soft, glowing horizon backdrop.",
  tags: ["sunset", "gradient", "background", "loop", "warm"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 0.4, min: 0.1, max: 1.5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.4;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: SunsetGradientComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const shift = Math.sin(t * speed) * 20;
    const gradient = ctx.createLinearGradient(0, 0, 0, size.height);
    gradient.addColorStop(0, `hsl(${260 + shift}, 60%, 25%)`);
    gradient.addColorStop(0.5, `hsl(${20 + shift}, 90%, 55%)`);
    gradient.addColorStop(1, `hsl(${45 + shift}, 95%, 65%)`);
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.restore();
  },
};
