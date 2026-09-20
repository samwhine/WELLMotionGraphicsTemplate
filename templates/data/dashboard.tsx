import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function parseStats(raw: string): { label: string; value: number }[] {
  return raw.split(";").map((part) => {
    const [label, value] = part.split("|").map((s) => s.trim());
    return { label: label ?? "", value: Number(value) || 0 };
  });
}

function statProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function DashboardComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const stats = parseStats(String(settings.stats));
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${stats.length}, 1fr)`,
          gap: fontSize,
          background: String(settings.cardColor),
          borderRadius: 16,
          padding: fontSize,
          width: "100%",
          maxWidth: 480,
        }}
      >
        {stats.map((s, i) => {
          const p = statProgress(i, currentTime, stagger, duration);
          const value = Math.round(s.value * p);
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <div style={{ fontSize: fontSize * 1.3, fontWeight: 800, color: String(settings.valueColor), fontVariantNumeric: "tabular-nums" }}>
                {value}
              </div>
              <div style={{ fontSize: fontSize * 0.4, color: String(settings.labelColor), textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {s.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const dashboardTemplate: MotionTemplate = {
  id: "dashboard",
  name: "Dashboard",
  category: "data",
  description: "A compact multi-stat card counts up each number one after another — a quick KPI dashboard summary.",
  tags: ["dashboard", "stats", "data", "kpi", "card"],
  style: ["Corporate", "Minimal"],
  supportedFormats: ["16:9", "9:16", "1:1"],
  controls: [
    { key: "stats", label: "Stats (label|value; ...)", type: "text", group: "Text", default: "Users|1240; Revenue|89; Growth|34" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 28, min: 16, max: 56, step: 2 },
    { key: "valueColor", label: "Value color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "cardColor", label: "Card color", type: "color", group: "Style", default: "#16171B" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.2, min: 0.05, max: 0.6, step: 0.05 },
    { key: "duration", label: "Duration per stat", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.4, step: 0.05 },
  ],
  render: (settings) => {
    const stats = parseStats(String(settings.stats));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: stats.length * stagger + duration + 0.3 };
  },
  Component: DashboardComponent,
  drawFrame: (ctx, settings, t, size) => {
    const stats = parseStats(String(settings.stats));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const fontSize = Number(settings.fontSize);
    const w = Math.min(size.width * 0.85, 480);
    const h = fontSize * 3.2;
    const left = size.width / 2 - w / 2;
    const top = size.height / 2 - h / 2;
    const colW = w / stats.length;

    ctx.save();
    ctx.fillStyle = String(settings.cardColor);
    roundRect(ctx, left, top, w, h, 16);
    ctx.fill();

    stats.forEach((s, i) => {
      const p = statProgress(i, t, stagger, duration);
      const value = Math.round(s.value * p);
      const cx = left + colW * (i + 0.5);
      ctx.textAlign = "center";
      ctx.font = `800 ${fontSize * 1.3}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = String(settings.valueColor);
      ctx.fillText(String(value), cx, top + h * 0.4);
      ctx.font = `600 ${fontSize * 0.4}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = String(settings.labelColor);
      ctx.fillText(s.label.toUpperCase(), cx, top + h * 0.72);
    });
    ctx.restore();
  },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
