import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function barProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function ComparisonBarsComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const valueA = Number(settings.valueA);
  const valueB = Number(settings.valueB);
  const max = Math.max(valueA, valueB, 1);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const fontSize = Number(settings.fontSize);

  const Bar = ({ label, value, color, index }: { label: string; value: number; color: string; index: number }) => {
    const p = barProgress(index, currentTime, stagger, duration);
    return (
      <div className="flex flex-col items-center gap-2" style={{ width: "35%" }}>
        <div style={{ fontSize: fontSize * 1.1, fontWeight: 800, color }}>{Math.round(value * p)}</div>
        <div className="flex w-full items-end" style={{ height: "50%" }}>
          <div style={{ width: "100%", height: `${(value / max) * 100 * p}%`, background: color, borderRadius: "6px 6px 0 0" }} />
        </div>
        <div style={{ fontSize: fontSize * 0.6, color: String(settings.labelColor) }}>{label}</div>
      </div>
    );
  };

  return (
    <div className="flex h-full w-full items-end justify-center gap-8 overflow-hidden pb-[15%]">
      <Bar label={String(settings.labelA)} value={valueA} color={String(settings.colorA)} index={0} />
      <Bar label={String(settings.labelB)} value={valueB} color={String(settings.colorB)} index={1} />
    </div>
  );
}

export const comparisonBarsTemplate: MotionTemplate = {
  id: "comparison-bars",
  name: "Comparison Bars",
  category: "data",
  description: "Two bars grow side by side with counting values — a quick visual before/after or A/B comparison.",
  tags: ["comparison", "bars", "data", "before after", "ab test"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "labelA", label: "Label A", type: "text", group: "Text", default: "Before" },
    { key: "labelB", label: "Label B", type: "text", group: "Text", default: "After" },
    { key: "valueA", label: "Value A", type: "number", group: "Text", default: 42 },
    { key: "valueB", label: "Value B", type: "number", group: "Text", default: 87 },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 26, min: 14, max: 48, step: 1 },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "colorA", label: "Color A", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "colorB", label: "Color B", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.2, min: 0.05, max: 0.5, step: 0.05 },
    { key: "duration", label: "Duration per bar", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.4, step: 0.05 },
  ],
  render: (settings) => {
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: stagger + duration + 0.4 };
  },
  Component: ComparisonBarsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const valueA = Number(settings.valueA);
    const valueB = Number(settings.valueB);
    const max = Math.max(valueA, valueB, 1);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const fontSize = Number(settings.fontSize);
    const bars = [
      { label: String(settings.labelA), value: valueA, color: String(settings.colorA), index: 0 },
      { label: String(settings.labelB), value: valueB, color: String(settings.colorB), index: 1 },
    ];
    const barW = size.width * 0.22;
    const gap = size.width * 0.1;
    const totalW = barW * 2 + gap;
    const startX = size.width / 2 - totalW / 2;
    const baseY = size.height * 0.85;
    const maxH = size.height * 0.45;

    ctx.save();
    bars.forEach((b, i) => {
      const p = barProgress(b.index, t, stagger, duration);
      const x = startX + i * (barW + gap);
      const h = (b.value / max) * maxH * p;
      ctx.fillStyle = b.color;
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

      ctx.textAlign = "center";
      ctx.font = `800 ${fontSize * 1.1}px Inter, system-ui, sans-serif`;
      ctx.fillText(String(Math.round(b.value * p)), x + barW / 2, baseY - h - fontSize);
      ctx.font = `400 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = String(settings.labelColor);
      ctx.fillText(b.label, x + barW / 2, baseY + fontSize * 0.7);
    });
    ctx.restore();
  },
};
