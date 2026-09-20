import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function FilmBurnComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const radius = progress * 140;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.fromColor) }}>
      <div
        className="absolute"
        style={{
          left: "50%",
          top: "50%",
          width: `${radius}%`,
          height: `${radius}%`,
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${String(settings.toColor)} 60%, ${String(settings.burnColor)} 85%, transparent 100%)`,
          filter: "blur(2px)",
        }}
      />
    </div>
  );
}

export const filmBurnTemplate: MotionTemplate = {
  id: "film-burn",
  name: "Film Burn",
  category: "transitions",
  description: "A warm, organic burn spreads from the center like film catching fire — an analog scene transition.",
  tags: ["film burn", "transition", "vintage", "analog", "warm"],
  style: ["Retro", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fromColor", label: "From color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "toColor", label: "To color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "burnColor", label: "Burn edge color", type: "color", group: "Style", default: "#FF8A3D" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicIn",
      advanced: true,
      options: [
        { label: "Cubic In", value: "cubicIn" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: FilmBurnComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    ctx.save();
    ctx.fillStyle = String(settings.fromColor);
    ctx.fillRect(0, 0, size.width, size.height);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const maxR = Math.hypot(size.width, size.height) * 0.75;
    const r = maxR * progress;
    ctx.filter = "blur(3px)";
    ctx.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const jitter = 1 + (seededRandom(i * 3.3) - 0.5) * 0.15;
      const px = cx + Math.cos(a) * r * jitter;
      const py = cy + Math.sin(a) * r * jitter;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const gradient = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r);
    gradient.addColorStop(0, String(settings.toColor));
    gradient.addColorStop(0.75, String(settings.burnColor));
    gradient.addColorStop(1, "transparent");
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
  },
};
