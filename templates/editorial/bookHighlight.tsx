import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("book-highlight-bar", duration, [track("scaleX", 0, 1, "cubicOut")], delay);
}

function BookHighlightComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-16" style={{ background: String(settings.pageColor) }}>
      <div style={{ maxWidth: "78%" }}>
        <div style={{ fontFamily: "Georgia, serif", fontSize: Number(settings.fontSize), lineHeight: 1.5, color: String(settings.textColor) }}>
          <span className="relative inline">
            <span
              ref={bind("book-highlight-bar")}
              className="absolute inset-y-0 left-0"
              style={{ width: "100%", background: String(settings.highlightColor), opacity: 0.5, transformOrigin: "left center" }}
            />
            <span className="relative">{String(settings.text)}</span>
          </span>
        </div>
        <div style={{ marginTop: 14, fontFamily: "Georgia, serif", fontSize: Number(settings.fontSize) * 0.45, color: String(settings.pageNumberColor) }}>
          {String(settings.citation)}
        </div>
      </div>
    </div>
  );
}

export const bookHighlightTemplate: MotionTemplate = {
  id: "book-highlight",
  name: "Book Highlight",
  category: "editorial",
  description: "A highlighter sweeps under a passage on a paper-toned page, like marking up a physical book.",
  tags: ["book", "highlight", "editorial", "quote", "literary"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Quote", type: "text", group: "Text", default: "It was the best of times, it was the worst of times." },
    { key: "citation", label: "Citation", type: "text", group: "Text", default: "A Tale of Two Cities, p. 1" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 34, min: 18, max: 64, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#0B0C0F" },
    { key: "pageNumberColor", label: "Citation color", type: "color", group: "Text", default: "rgba(11,12,15,0.5)" },
    { key: "pageColor", label: "Page color", type: "color", group: "Style", default: "#F1EBDD" },
    { key: "highlightColor", label: "Highlight color", type: "color", group: "Style", default: "#FFE066" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.3, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.5 };
  },
  Component: BookHighlightComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scaleX = Number(frame.scaleX ?? 1);
    const fontSize = Number(settings.fontSize);
    const text = String(settings.text);
    ctx.save();
    ctx.fillStyle = String(settings.pageColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `400 ${fontSize}px Georgia, serif`;
    const maxWidth = size.width * 0.72;
    const left = size.width / 2 - maxWidth / 2;
    const top = size.height / 2 - fontSize * 0.6;
    const metrics = ctx.measureText(text);

    ctx.globalAlpha = 0.5;
    ctx.fillStyle = String(settings.highlightColor);
    ctx.fillRect(left, top - fontSize * 0.65, Math.min(metrics.width, maxWidth) * scaleX, fontSize * 1.3);

    ctx.globalAlpha = 1;
    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "left";
    ctx.fillText(text, left, top, maxWidth);

    ctx.font = `400 ${fontSize * 0.45}px Georgia, serif`;
    ctx.fillStyle = String(settings.pageNumberColor);
    ctx.fillText(String(settings.citation), left, top + fontSize * 1.1);
    ctx.restore();
  },
};
