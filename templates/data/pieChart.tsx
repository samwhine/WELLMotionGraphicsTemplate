import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function parseSlices(raw: string): { label: string; value: number; color: string }[] {
  const palette = ["#5B8CFF", "#FF5B7A", "#5BE07A", "#FFD65B", "#B85BFF", "#FF8A3D"];
  return raw.split(";").map((part, i) => {
    const [label, value] = part.split("|").map((s) => s.trim());
    return { label: label ?? "", value: Number(value) || 0, color: palette[i % palette.length]! };
  });
}

function sliceProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function PieChartComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const slices = parseSlices(String(settings.slices));
  const total = slices.reduce((a, s) => a + s.value, 0) || 1;
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const size = Number(settings.size);

  let cumulative = 0;
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)" }}>
        {slices.map((s, i) => {
          const p = sliceProgress(i, currentTime, stagger, duration);
          const startFrac = cumulative / total;
          const sweep = (s.value / total) * p;
          cumulative += s.value;
          return <circle key={i} cx={50} cy={50} r={40} fill="none" stroke={s.color} strokeWidth={40} strokeDasharray={`${sweep * 251.2} 251.2`} strokeDashoffset={-startFrac * 251.2} />;
        })}
      </svg>
    </div>
  );
}

export const pieChartTemplate: MotionTemplate = {
  id: "pie-chart",
  name: "Pie Chart",
  category: "data",
  description: "Pie slices sweep in one after another to fill their proportions — a simple animated pie breakdown.",
  tags: ["pie", "chart", "data", "proportion", "breakdown"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "slices", label: "Slices (label|value; ...)", type: "text", group: "Text", default: "Product|45; Marketing|30; Ops|25" },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 220, min: 100, max: 440, step: 10 },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.2, min: 0.05, max: 0.5, step: 0.05 },
    { key: "duration", label: "Duration per slice", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
  ],
  render: (settings) => {
    const slices = parseSlices(String(settings.slices));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: slices.length * stagger + duration + 0.3 };
  },
  Component: PieChartComponent,
  drawFrame: (ctx, settings, t, size) => {
    const slices = parseSlices(String(settings.slices));
    const total = slices.reduce((a, s) => a + s.value, 0) || 1;
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const s = Number(settings.size) / 100;
    const cx = size.width / 2;
    const cy = size.height / 2;
    const r = 40 * s;

    ctx.save();
    ctx.lineWidth = 40 * s;
    let cumulative = 0;
    slices.forEach((sl, i) => {
      const p = sliceProgress(i, t, stagger, duration);
      const startAngle = (cumulative / total) * Math.PI * 2 - Math.PI / 2;
      const sweep = (sl.value / total) * p * Math.PI * 2;
      cumulative += sl.value;
      if (sweep <= 0.001) return;
      ctx.strokeStyle = sl.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, startAngle + sweep);
      ctx.stroke();
    });
    ctx.restore();
  },
};
