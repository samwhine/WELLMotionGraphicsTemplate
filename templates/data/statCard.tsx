import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function StatCardComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const delay = Number(settings.delay);
  const duration = Number(settings.duration);
  const eased = progressAt(currentTime, delay, duration, String(settings.easing) as EasingName);
  const from = Number(settings.from);
  const to = Number(settings.to);
  const value = from + (to - from) * eased;
  const cardProgress = progressAt(currentTime, 0, 0.3, "cubicOut");

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden p-8">
      <div
        style={{
          opacity: cardProgress,
          transform: `translateY(${(1 - cardProgress) * 12}px)`,
          background: String(settings.cardColor),
          borderRadius: 16,
          padding: "28px 36px",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 6,
          border: `1px solid ${String(settings.borderColor)}`,
        }}
      >
        <div style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.valueColor), fontVariantNumeric: "tabular-nums" }}>
          {Math.round(value).toLocaleString()}
          {String(settings.suffix)}
        </div>
        <div style={{ fontSize: Number(settings.fontSize) * 0.28, color: String(settings.labelColor), letterSpacing: "0.04em", textTransform: "uppercase" }}>
          {String(settings.label)}
        </div>
      </div>
    </div>
  );
}

export const statCardTemplate: MotionTemplate = {
  id: "stat-card",
  name: "Stat Card",
  category: "data",
  description: "A bordered card lifts in with a counting number and label — for KPIs, milestones, and stats.",
  tags: ["stat", "card", "kpi", "data", "number"],
  style: ["Corporate", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "label", label: "Label", type: "text", group: "Text", default: "Active users" },
    { key: "from", label: "From", type: "number", group: "Text", default: 0 },
    { key: "to", label: "To", type: "number", group: "Text", default: 24800 },
    { key: "suffix", label: "Suffix", type: "text", group: "Text", default: "+" },
    { key: "fontSize", label: "Value size", type: "slider", group: "Text", default: 56, min: 28, max: 120, step: 2 },
    { key: "valueColor", label: "Value color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "cardColor", label: "Card color", type: "color", group: "Style", default: "#16171B" },
    { key: "borderColor", label: "Border color", type: "color", group: "Style", default: "rgba(255,255,255,0.1)" },
    { key: "duration", label: "Count duration", type: "slider", group: "Animation", default: 1.4, min: 0.4, max: 3, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.2, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicOut",
      advanced: true,
      options: [
        { label: "Cubic Out", value: "cubicOut" },
        { label: "Expo Out", value: "expoOut" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.5 };
  },
  Component: StatCardComponent,
  drawFrame: (ctx, settings, t, size) => {
    const eased = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const from = Number(settings.from);
    const to = Number(settings.to);
    const value = from + (to - from) * eased;
    const cardProgress = progressAt(t, 0, 0.3, "cubicOut");
    const fontSize = Number(settings.fontSize);
    const label = String(settings.label);
    const valueText = `${Math.round(value).toLocaleString()}${settings.suffix}`;

    ctx.save();
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    const valueW = ctx.measureText(valueText).width;
    ctx.font = `600 ${fontSize * 0.28}px Inter, system-ui, sans-serif`;
    const labelW = ctx.measureText(label.toUpperCase()).width;
    const cardW = Math.max(valueW, labelW) + 72;
    const cardH = fontSize * 1.6;
    const x = size.width / 2 - cardW / 2;
    const y = size.height / 2 - cardH / 2 + (1 - cardProgress) * 12;
    const r = 16;

    ctx.globalAlpha = cardProgress;
    ctx.fillStyle = String(settings.cardColor);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + cardW, y, x + cardW, y + cardH, r);
    ctx.arcTo(x + cardW, y + cardH, x, y + cardH, r);
    ctx.arcTo(x, y + cardH, x, y, r);
    ctx.arcTo(x, y, x + cardW, y, r);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = "left";
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.valueColor);
    ctx.fillText(valueText, x + 36, y + cardH * 0.42);
    ctx.font = `600 ${fontSize * 0.28}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.labelColor);
    ctx.fillText(label.toUpperCase(), x + 36, y + cardH * 0.75);
    ctx.restore();
  },
};
