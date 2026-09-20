import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function hexPoints(r: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    pts.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }
  return pts;
}

function HexagonRevealComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const scale = progress * 3;
  const pts = hexPoints(45);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <polygon
          points={pts.map(([x, y]) => `${x + 50},${y + 50}`).join(" ")}
          fill={String(settings.color)}
          style={{ transformOrigin: "50px 50px", transform: `scale(${scale})` }}
        />
      </svg>
    </div>
  );
}

export const hexagonRevealTemplate: MotionTemplate = {
  id: "hexagon-reveal",
  name: "Hexagon Reveal",
  category: "shapes",
  description: "A hexagon grows from the center to fill the frame with color — a modern, tech-inspired reveal.",
  tags: ["hexagon", "shape", "reveal", "geometric", "digital"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Reveal color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicOut",
      advanced: true,
      options: [
        { label: "Cubic Out", value: "cubicOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: HexagonRevealComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const scale = progress * 3;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.color);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const baseR = Math.min(size.width, size.height) * 0.45;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    const pts = hexPoints(baseR);
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};
