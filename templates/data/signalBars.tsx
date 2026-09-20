import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function barActive(index: number, seconds: number, stagger: number, duration: number, activeBars: number) {
  if (index >= activeBars) return 0;
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing("cubicOut")(t);
}

function SignalBarsComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const totalBars = 5;
  const activeBars = Number(settings.activeBars);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-end justify-center overflow-hidden" style={{ gap: size * 0.08 }}>
      {Array.from({ length: totalBars }, (_, i) => {
        const progress = barActive(i, currentTime, stagger, duration, activeBars);
        const h = size * (0.35 + i * 0.16);
        return (
          <div
            key={i}
            style={{
              width: size * 0.14,
              height: h * (0.2 + progress * 0.8),
              background: i < activeBars ? String(settings.activeColor) : String(settings.inactiveColor),
              borderRadius: 2,
              alignSelf: "flex-end",
            }}
          />
        );
      })}
    </div>
  );
}

export const signalBarsTemplate: MotionTemplate = {
  id: "signal-bars",
  name: "Signal",
  category: "data",
  description: "Signal strength bars fill in one after another — for connectivity, strength, or rating displays.",
  tags: ["signal", "bars", "data", "ui", "connectivity"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "activeBars", label: "Active bars", type: "slider", group: "Text", default: 4, min: 0, max: 5, step: 1 },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 100, min: 50, max: 220, step: 10 },
    { key: "activeColor", label: "Active color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "inactiveColor", label: "Inactive color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.1, min: 0.02, max: 0.3, step: 0.02 },
    { key: "duration", label: "Duration per bar", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 0.6, step: 0.05 },
  ],
  render: (settings) => {
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: 5 * stagger + duration + 0.3 };
  },
  Component: SignalBarsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const totalBars = 5;
    const activeBars = Number(settings.activeBars);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const s = Number(settings.size);
    const gap = s * 0.08;
    const barW = s * 0.14;
    const totalW = totalBars * barW + (totalBars - 1) * gap;
    const startX = size.width / 2 - totalW / 2;
    const baseY = size.height / 2 + s * 0.4;

    ctx.save();
    for (let i = 0; i < totalBars; i++) {
      const progress = barActive(i, t, stagger, duration, activeBars);
      const maxH = s * (0.35 + i * 0.16);
      const h = maxH * (0.2 + progress * 0.8);
      ctx.fillStyle = i < activeBars ? String(settings.activeColor) : String(settings.inactiveColor);
      ctx.fillRect(startX + i * (barW + gap), baseY - h, barW, h);
    }
    ctx.restore();
  },
};
