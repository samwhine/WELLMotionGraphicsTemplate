import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function parseItems(raw: string): { label: string; value: number }[] {
  return raw.split(";").map((part) => {
    const [label, value] = part.split("|").map((s) => s.trim());
    return { label: label ?? "", value: Number(value) || 0 };
  });
}

function ringProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function PercentageRingGroupComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const items = parseItems(String(settings.items));
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const ringSize = Number(settings.ringSize);

  return (
    <div className="flex h-full w-full items-center justify-center gap-8 overflow-hidden px-10">
      {items.map((item, i) => {
        const p = ringProgress(i, currentTime, stagger, duration);
        const percent = p * item.value;
        return (
          <div key={i} className="relative flex flex-col items-center gap-2" style={{ width: ringSize }}>
            <svg width={ringSize} height={ringSize} viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)" }}>
              <circle cx={50} cy={50} r={42} fill="none" stroke={String(settings.trackColor)} strokeWidth={9} />
              <circle
                cx={50}
                cy={50}
                r={42}
                fill="none"
                stroke={String(settings.color)}
                strokeWidth={9}
                strokeLinecap="round"
                pathLength={100}
                style={{ strokeDasharray: 100, strokeDashoffset: 100 - percent }}
              />
            </svg>
            <div style={{ position: "absolute", top: "38%", fontSize: ringSize * 0.16, fontWeight: 800, color: String(settings.color) }}>
              {Math.round(percent)}%
            </div>
            <div style={{ fontSize: ringSize * 0.1, color: String(settings.labelColor) }}>{item.label}</div>
          </div>
        );
      })}
    </div>
  );
}

export const percentageRingGroupTemplate: MotionTemplate = {
  id: "percentage-ring-group",
  name: "Percentage Ring Group",
  category: "data",
  description: "Several small percentage rings fill in one after another — for comparing multiple metrics at once.",
  tags: ["percentage", "rings", "data", "group", "comparison"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["16:9", "9:16", "1:1"],
  controls: [
    { key: "items", label: "Items (label|value; ...)", type: "text", group: "Text", default: "Q1|65; Q2|78; Q3|92" },
    { key: "ringSize", label: "Ring size", type: "slider", group: "Style", default: 120, min: 60, max: 220, step: 10 },
    { key: "color", label: "Ring color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "trackColor", label: "Track color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.25, min: 0.05, max: 0.6, step: 0.05 },
    { key: "duration", label: "Duration per ring", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.4, step: 0.05 },
  ],
  render: (settings) => {
    const items = parseItems(String(settings.items));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: items.length * stagger + duration + 0.3 };
  },
  Component: PercentageRingGroupComponent,
  drawFrame: (ctx, settings, t, size) => {
    const items = parseItems(String(settings.items));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const ringSize = Number(settings.ringSize);
    const gap = ringSize * 0.4;
    const totalW = items.length * ringSize + (items.length - 1) * gap;
    const startX = size.width / 2 - totalW / 2;
    const cy = size.height / 2;

    ctx.save();
    items.forEach((item, i) => {
      const p = ringProgress(i, t, stagger, duration);
      const percent = p * item.value;
      const cx = startX + i * (ringSize + gap) + ringSize / 2;
      const r = ringSize * 0.42;
      ctx.strokeStyle = String(settings.trackColor);
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = String(settings.color);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (percent / 100) * Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = String(settings.color);
      ctx.font = `800 ${ringSize * 0.16}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${Math.round(percent)}%`, cx, cy - ringSize * 0.05);
      ctx.fillStyle = String(settings.labelColor);
      ctx.font = `400 ${ringSize * 0.1}px Inter, system-ui, sans-serif`;
      ctx.fillText(item.label, cx, cy + ringSize * 0.58);
    });
    ctx.restore();
  },
};
