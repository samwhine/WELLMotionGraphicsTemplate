import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function itemProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function KineticListComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const items = String(settings.items)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full flex-col items-start justify-center gap-3 overflow-hidden px-16">
      {items.map((item, i) => {
        const p = itemProgress(i, currentTime, stagger, duration);
        return (
          <div key={i} className="flex items-center gap-3" style={{ opacity: p, transform: `translateX(${(1 - p) * 20}px)` }}>
            <svg width={fontSize} height={fontSize} viewBox="0 0 24 24" fill="none">
              <circle cx={12} cy={12} r={10} fill={String(settings.accentColor)} />
              <path d="M7 12.5l3 3 6-6.5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize, color: String(settings.textColor), fontWeight: 500 }}>{item}</span>
          </div>
        );
      })}
    </div>
  );
}

export const kineticListTemplate: MotionTemplate = {
  id: "kinetic-list",
  name: "Kinetic List",
  category: "text",
  description: "A checklist of items slides and fades in one by one with a checkmark badge — for feature lists.",
  tags: ["list", "text", "checklist", "stagger", "kinetic typography"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "items", label: "Items (comma-separated)", type: "text", group: "Text", default: "Fast setup, No login required, Export anywhere" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 32, min: 16, max: 60, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "accentColor", label: "Check color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.25, min: 0.1, max: 0.6, step: 0.05 },
    { key: "duration", label: "Duration per item", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.8, step: 0.05 },
  ],
  render: (settings) => {
    const items = String(settings.items).split(",").filter(Boolean);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: items.length * stagger + duration + 0.3 };
  },
  Component: KineticListComponent,
  drawFrame: (ctx, settings, t, size) => {
    const items = String(settings.items)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const fontSize = Number(settings.fontSize);
    const gap = fontSize * 0.8;
    const left = size.width * 0.14;
    const totalH = items.length * fontSize + (items.length - 1) * gap;
    let y = size.height / 2 - totalH / 2 + fontSize / 2;

    ctx.save();
    items.forEach((item, i) => {
      const p = itemProgress(i, t, stagger, duration);
      if (p <= 0.01) {
        y += fontSize + gap;
        return;
      }
      ctx.save();
      ctx.globalAlpha = p;
      const x = left + (1 - p) * 20;
      ctx.fillStyle = String(settings.accentColor);
      ctx.beginPath();
      ctx.arc(x + fontSize / 2, y, fontSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x + fontSize * 0.3, y);
      ctx.lineTo(x + fontSize * 0.45, y + fontSize * 0.15);
      ctx.lineTo(x + fontSize * 0.7, y - fontSize * 0.2);
      ctx.stroke();

      ctx.fillStyle = String(settings.textColor);
      ctx.font = `500 ${fontSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(item, x + fontSize * 1.4, y);
      ctx.restore();
      y += fontSize + gap;
    });
    ctx.restore();
  },
};
