import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function PollComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const pctA = Number(settings.percentA);
  const pctB = 100 - pctA;
  const fontSize = Number(settings.fontSize);

  const Row = ({ label, pct }: { label: string; pct: number }) => (
    <div className="relative w-full overflow-hidden rounded-lg" style={{ background: String(settings.trackColor) }}>
      <div
        className="absolute inset-y-0 left-0"
        style={{ width: `${pct * progress}%`, background: String(settings.fillColor), opacity: 0.5 }}
      />
      <div className="relative flex items-center justify-between px-4" style={{ height: fontSize * 2, fontSize }}>
        <span style={{ color: String(settings.textColor) }}>{label}</span>
        <span style={{ color: String(settings.textColor), fontWeight: 700 }}>{Math.round(pct * progress)}%</span>
      </div>
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden px-14">
      <Row label={String(settings.optionA)} pct={pctA} />
      <Row label={String(settings.optionB)} pct={pctB} />
    </div>
  );
}

export const pollTemplate: MotionTemplate = {
  id: "poll",
  name: "Poll",
  category: "social",
  description: "Two poll options fill in with their result percentages — for reveals, votes, and audience results.",
  tags: ["poll", "vote", "social", "results", "bars"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "optionA", label: "Option A", type: "text", group: "Text", default: "Coffee" },
    { key: "optionB", label: "Option B", type: "text", group: "Text", default: "Tea" },
    { key: "percentA", label: "Option A %", type: "slider", group: "Text", default: 64, min: 0, max: 100, step: 1 },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 22, min: 14, max: 40, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "fillColor", label: "Fill color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "trackColor", label: "Track color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.3, max: 2, step: 0.1 },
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
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.5 };
  },
  Component: PollComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const pctA = Number(settings.percentA);
    const rows = [
      { label: String(settings.optionA), pct: pctA },
      { label: String(settings.optionB), pct: 100 - pctA },
    ];
    const fontSize = Number(settings.fontSize);
    const rowH = fontSize * 2;
    const gap = 12;
    const barW = size.width * 0.72;
    const x = (size.width - barW) / 2;
    let y = size.height / 2 - (rowH * 2 + gap) / 2;

    ctx.save();
    rows.forEach((row) => {
      ctx.fillStyle = String(settings.trackColor);
      ctx.fillRect(x, y, barW, rowH);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = String(settings.fillColor);
      ctx.fillRect(x, y, (barW * row.pct * progress) / 100, rowH);
      ctx.globalAlpha = 1;
      ctx.fillStyle = String(settings.textColor);
      ctx.font = `400 ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(row.label, x + 16, y + rowH / 2);
      ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.fillText(`${Math.round(row.pct * progress)}%`, x + barW - 16, y + rowH / 2);
      y += rowH + gap;
    });
    ctx.restore();
  },
};
