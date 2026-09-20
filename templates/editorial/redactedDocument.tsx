import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function barProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing("cubicOut")(t);
}

function RedactedDocumentComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const lineWidths = [88, 65, 92, 50, 78];
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full flex-col items-start justify-center gap-3 overflow-hidden px-16">
      {lineWidths.map((w, i) => {
        const progress = barProgress(i, currentTime, stagger, duration);
        return (
          <div key={i} className="relative" style={{ width: `${w}%`, height: fontSize * 0.55 }}>
            <div className="absolute inset-0 rounded-sm" style={{ background: String(settings.textLineColor) }} />
            <div
              className="absolute inset-y-0 left-0 rounded-sm"
              style={{ width: `${progress * 100}%`, background: String(settings.barColor) }}
            />
          </div>
        );
      })}
    </div>
  );
}

export const redactedDocumentTemplate: MotionTemplate = {
  id: "redacted-document",
  name: "Redacted Document",
  category: "editorial",
  description: "Black bars sweep across lines of text one after another — a classified, censored document look.",
  tags: ["redacted", "document", "editorial", "classified", "censored"],
  style: ["Editorial", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fontSize", label: "Line thickness base", type: "slider", group: "Style", default: 32, min: 16, max: 60, step: 2 },
    { key: "textLineColor", label: "Text line color", type: "color", group: "Style", default: "rgba(255,255,255,0.55)" },
    { key: "barColor", label: "Redaction color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.15, min: 0.05, max: 0.4, step: 0.05 },
    { key: "duration", label: "Duration per line", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 0.6, step: 0.05 },
  ],
  render: (settings) => {
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: 5 * stagger + duration + 0.5 };
  },
  Component: RedactedDocumentComponent,
  drawFrame: (ctx, settings, t, size) => {
    const lineWidths = [88, 65, 92, 50, 78];
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const fontSize = Number(settings.fontSize);
    const lineH = fontSize * 0.55;
    const gap = fontSize * 0.35;
    const left = size.width * 0.14;
    const totalH = lineWidths.length * lineH + (lineWidths.length - 1) * gap;
    let y = size.height / 2 - totalH / 2;

    ctx.save();
    lineWidths.forEach((w, i) => {
      const lineW = (size.width * 0.72 * w) / 100;
      const progress = barProgress(i, t, stagger, duration);
      ctx.fillStyle = String(settings.textLineColor);
      ctx.fillRect(left, y, lineW, lineH);
      ctx.fillStyle = String(settings.barColor);
      ctx.fillRect(left, y, lineW * progress, lineH);
      y += lineH + gap;
    });
    ctx.restore();
  },
};
