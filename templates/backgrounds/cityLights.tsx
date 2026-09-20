import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function lightFrame(index: number, seconds: number) {
  const seed = index * 4.1;
  const x = seededRandom(seed) * 100;
  const y = 40 + seededRandom(seed + 1) * 55;
  const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(seconds * (0.5 + seededRandom(seed + 2) * 1.5) + seed));
  const w = 3 + seededRandom(seed + 3) * 6;
  return { x, y, twinkle, w };
}

function CityLightsComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.count);
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {Array.from({ length: count }, (_, i) => {
        const l = lightFrame(i, currentTime);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${l.x}%`,
              top: `${l.y}%`,
              width: l.w,
              height: l.w * 0.7,
              background: String(settings.lightColor),
              opacity: l.twinkle,
              borderRadius: 2,
            }}
          />
        );
      })}
    </div>
  );
}

export const cityLightsTemplate: MotionTemplate = {
  id: "city-lights",
  name: "City Lights",
  category: "backgrounds",
  description: "Small rectangular window lights twinkle across a dark skyline backdrop, looping — an urban night scene.",
  tags: ["city", "lights", "background", "loop", "night", "skyline"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0A0E1A" },
    { key: "lightColor", label: "Light color", type: "color", group: "Style", default: "#FFD98A" },
    { key: "count", label: "Light count", type: "slider", group: "Style", default: 50, min: 20, max: 120, step: 10 },
  ],
  render: () => ({ clips: [], totalDuration: 6 }),
  Component: CityLightsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.lightColor);
    for (let i = 0; i < count; i++) {
      const l = lightFrame(i, t);
      ctx.globalAlpha = l.twinkle;
      const x = (l.x / 100) * size.width;
      const y = (l.y / 100) * size.height;
      ctx.fillRect(x, y, l.w, l.w * 0.7);
    }
    ctx.restore();
  },
};
