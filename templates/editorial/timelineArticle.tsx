import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function parseEvents(raw: string): { date: string; label: string }[] {
  return raw.split(";").map((part) => {
    const [date, label] = part.split("|").map((s) => s.trim());
    return { date: date ?? "", label: label ?? "" };
  });
}

function dotProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function TimelineArticleComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const events = parseEvents(String(settings.events));
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const lineProgress = Math.min(1, currentTime / (events.length * stagger + duration));

  return (
    <div className="relative flex h-full w-full items-center overflow-hidden px-14">
      <div className="relative w-full">
        <div className="absolute left-0 top-1/2 h-[2px] w-full -translate-y-1/2" style={{ background: String(settings.lineColor) }} />
        <div
          className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2"
          style={{ width: `${lineProgress * 100}%`, background: String(settings.accentColor) }}
        />
        <div className="relative flex justify-between">
          {events.map((e, i) => {
            const p = dotProgress(i, currentTime, stagger, duration);
            return (
              <div key={i} className="flex flex-col items-center gap-2" style={{ transform: `scale(${p})` }}>
                <div style={{ fontSize: Number(settings.fontSize) * 0.4, color: String(settings.dateColor) }}>{e.date}</div>
                <div style={{ width: 12, height: 12, borderRadius: "50%", background: String(settings.accentColor) }} />
                <div style={{ fontSize: Number(settings.fontSize) * 0.45, color: String(settings.labelColor), textAlign: "center", maxWidth: 90 }}>
                  {e.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export const timelineArticleTemplate: MotionTemplate = {
  id: "timeline-article",
  name: "Timeline Article",
  category: "editorial",
  description: "A horizontal timeline draws left to right with dated dots popping in — for history and milestones.",
  tags: ["timeline", "editorial", "history", "milestones", "data"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["16:9", "9:16", "1:1"],
  controls: [
    { key: "events", label: "Events (date|label; ...)", type: "text", group: "Text", default: "2021|Founded; 2023|Series A; 2026|IPO" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 32, min: 16, max: 60, step: 2 },
    { key: "dateColor", label: "Date color", type: "color", group: "Text", default: "#9AA0AC" },
    { key: "labelColor", label: "Label color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "lineColor", label: "Line color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "accentColor", label: "Accent color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 0.8, step: 0.05 },
    { key: "duration", label: "Duration per dot", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.8, step: 0.05 },
  ],
  render: (settings) => {
    const events = parseEvents(String(settings.events));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: events.length * stagger + duration + 0.3 };
  },
  Component: TimelineArticleComponent,
  drawFrame: (ctx, settings, t, size) => {
    const events = parseEvents(String(settings.events));
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const fontSize = Number(settings.fontSize);
    const left = size.width * 0.1;
    const right = size.width * 0.9;
    const cy = size.height / 2;
    const lineProgress = Math.min(1, t / (events.length * stagger + duration));

    ctx.save();
    ctx.strokeStyle = String(settings.lineColor);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, cy);
    ctx.lineTo(right, cy);
    ctx.stroke();

    ctx.strokeStyle = String(settings.accentColor);
    ctx.beginPath();
    ctx.moveTo(left, cy);
    ctx.lineTo(left + (right - left) * lineProgress, cy);
    ctx.stroke();

    events.forEach((e, i) => {
      const x = left + (i / Math.max(1, events.length - 1)) * (right - left);
      const p = dotProgress(i, t, stagger, duration);
      if (p <= 0.01) return;
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(p, p);
      ctx.fillStyle = String(settings.accentColor);
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `400 ${fontSize * 0.4}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = String(settings.dateColor);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(e.date, 0, -fontSize * 0.7);
      ctx.font = `400 ${fontSize * 0.45}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = String(settings.labelColor);
      ctx.fillText(e.label, 0, fontSize * 0.7);
      ctx.restore();
    });
    ctx.restore();
  },
};
