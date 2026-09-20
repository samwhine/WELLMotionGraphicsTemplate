import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function parseValues(raw: string): number[] {
  return raw
    .split(",")
    .map((v) => Number(v.trim()))
    .filter((v) => !Number.isNaN(v));
}

function barHeightFrac(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing("cubicOut")(t);
}

function BarChartComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const values = parseValues(String(settings.values));
  const max = Math.max(...values, 1);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);

  return (
    <div className="flex h-full w-full items-end justify-center gap-3 overflow-hidden px-14 pb-[18%]">
      {values.map((v, i) => {
        const frac = barHeightFrac(i, currentTime, stagger, duration);
        return (
          <div
            key={i}
            style={{
              width: `${Math.min(60, 260 / values.length)}px`,
              height: `${(v / max) * 100 * frac}%`,
              background: String(settings.color),
              borderRadius: "6px 6px 0 0",
            }}
          />
        );
      })}
    </div>
  );
}

export const barChartTemplate: MotionTemplate = {
  id: "bar-chart",
  name: "Bar Chart",
  category: "data",
  description: "Vertical bars grow up to their values one after another — a simple animated data comparison.",
  tags: ["bar", "chart", "data", "graph", "stagger"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "values", label: "Values (comma-separated)", type: "text", group: "Text", default: "40, 65, 30, 85, 55" },
    { key: "color", label: "Bar color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.1, min: 0.02, max: 0.3, step: 0.02 },
    { key: "duration", label: "Duration per bar", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
  ],
  render: (settings) => {
    const values = parseValues(String(settings.values));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: values.length * stagger + duration + 0.3 };
  },
  Component: BarChartComponent,
  drawFrame: (ctx, settings, t, size) => {
    const values = parseValues(String(settings.values));
    const max = Math.max(...values, 1);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const gap = 12;
    const barW = Math.min(60, (size.width * 0.72) / values.length - gap);
    const totalW = values.length * barW + (values.length - 1) * gap;
    const startX = size.width / 2 - totalW / 2;
    const baseY = size.height * 0.82;
    const maxH = size.height * 0.6;

    ctx.save();
    ctx.fillStyle = String(settings.color);
    values.forEach((v, i) => {
      const frac = barHeightFrac(i, t, stagger, duration);
      const h = (v / max) * maxH * frac;
      const x = startX + i * (barW + gap);
      const r = Math.min(6, barW / 2);
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - h + r);
      ctx.arcTo(x, baseY - h, x + r, baseY - h, r);
      ctx.lineTo(x + barW - r, baseY - h);
      ctx.arcTo(x + barW, baseY - h, x + barW, baseY - h + r, r);
      ctx.lineTo(x + barW, baseY);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  },
};
