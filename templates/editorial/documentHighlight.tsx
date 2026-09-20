import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function DocumentHighlightComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const lineWidths = [92, 78, 85, 60];
  const highlightLine = Number(settings.highlightLine);
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);

  return (
    <div className="flex h-full w-full flex-col items-start justify-center gap-3 overflow-hidden px-16">
      {lineWidths.map((w, i) => (
        <div key={i} className="relative" style={{ width: `${w}%`, height: Number(settings.fontSize) * 0.5 }}>
          {i === highlightLine && (
            <div
              className="absolute inset-y-0 left-0"
              style={{ width: `${progress * 100}%`, background: String(settings.highlightColor), opacity: 0.4, borderRadius: 3 }}
            />
          )}
          <div className="absolute inset-0 rounded-sm" style={{ background: String(settings.lineColor) }} />
        </div>
      ))}
    </div>
  );
}

export const documentHighlightTemplate: MotionTemplate = {
  id: "document-highlight",
  name: "Document Highlight",
  category: "editorial",
  description: "A highlighter sweeps across one line of a document mockup — for calling out a passage in text.",
  tags: ["document", "highlight", "editorial", "text", "annotation"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "highlightLine", label: "Line to highlight", type: "slider", group: "Style", default: 1, min: 0, max: 3, step: 1 },
    { key: "lineColor", label: "Text line color", type: "color", group: "Style", default: "rgba(255,255,255,0.65)" },
    { key: "highlightColor", label: "Highlight color", type: "color", group: "Style", default: "#FFE066" },
    { key: "fontSize", label: "Line thickness base", type: "slider", group: "Style", default: 32, min: 16, max: 60, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.3, min: 0, max: 1.5, step: 0.05 },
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
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: DocumentHighlightComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const lineWidths = [92, 78, 85, 60];
    const highlightLine = Number(settings.highlightLine);
    const fontSize = Number(settings.fontSize);
    const lineH = fontSize * 0.5;
    const gap = fontSize * 0.35;
    const left = size.width * 0.14;
    const totalH = lineWidths.length * lineH + (lineWidths.length - 1) * gap;
    let y = size.height / 2 - totalH / 2;

    ctx.save();
    lineWidths.forEach((w, i) => {
      const lineW = (size.width * 0.72 * w) / 100;
      if (i === highlightLine) {
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = String(settings.highlightColor);
        ctx.fillRect(left, y, lineW * progress, lineH);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = String(settings.lineColor);
      ctx.fillRect(left, y, lineW, lineH);
      y += lineH + gap;
    });
    ctx.restore();
  },
};
