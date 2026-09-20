import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const mark = makeClip("citation-mark", duration * 0.6, [track("scale", 0, 1, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
  const line = makeClip("citation-line", duration, [track("scaleX", 0, 1, "cubicOut")], delay + duration * 0.2);
  const source = makeClip("citation-source", duration * 0.6, [track("opacity", 0, 1, "easeOut")], delay + duration * 0.5);
  return { mark, line, source };
}

function CitationComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full flex-col items-start justify-center gap-3 overflow-hidden px-16">
      <div ref={bind("citation-mark")} style={{ fontSize: Number(settings.fontSize) * 1.4, color: String(settings.accentColor), lineHeight: 1 }}>
        &ldquo;
      </div>
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 500, color: String(settings.textColor), lineHeight: 1.35, maxWidth: "80%" }}>
        {String(settings.text)}
      </div>
      <div
        ref={bind("citation-line")}
        style={{ width: 40, height: 2, background: String(settings.accentColor), transformOrigin: "left center" }}
      />
      <div ref={bind("citation-source")} style={{ fontSize: Number(settings.fontSize) * 0.4, color: String(settings.sourceColor) }}>
        {String(settings.source)}
      </div>
    </div>
  );
}

export const citationTemplate: MotionTemplate = {
  id: "citation",
  name: "Citation",
  category: "editorial",
  description: "A citation mark fades in, the line reads on, then a small divider and source follow — editorial and sourced.",
  tags: ["citation", "editorial", "quote", "source", "text"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "Design is how it works, not just how it looks." },
    { key: "source", label: "Source", type: "text", group: "Text", default: "Steve Jobs, 2003" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 40, min: 18, max: 80, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "sourceColor", label: "Source color", type: "color", group: "Text", default: "#9AA0AC" },
    { key: "accentColor", label: "Accent color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.4, max: 1.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { mark, line, source } = buildClips(settings);
    return { clips: [mark, line, source], totalDuration: (source.delay ?? 0) + source.duration + 0.6 };
  },
  Component: CitationComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { mark, line, source } = buildClips(settings);
    const mf = sampleClip(mark, t);
    const lf = sampleClip(line, t);
    const sf = sampleClip(source, t);
    const fontSize = Number(settings.fontSize);
    const left = size.width * 0.14;
    let y = size.height * 0.32;

    ctx.save();
    ctx.textAlign = "left";
    ctx.font = `700 ${fontSize * 1.4}px Georgia, serif`;
    ctx.globalAlpha = Number(mf.opacity ?? 1);
    ctx.fillStyle = String(settings.accentColor);
    ctx.fillText("\u201C", left, y);

    y += fontSize * 0.9;
    ctx.globalAlpha = 1;
    ctx.font = `500 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.textColor);
    ctx.fillText(String(settings.text), left, y, size.width * 0.72);

    y += fontSize * 0.9;
    ctx.strokeStyle = String(settings.accentColor);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + 40 * Number(lf.scaleX ?? 1), y);
    ctx.stroke();

    y += fontSize * 0.55;
    ctx.globalAlpha = Number(sf.opacity ?? 1);
    ctx.font = `400 ${fontSize * 0.4}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.sourceColor);
    ctx.fillText(String(settings.source), left, y);
    ctx.restore();
  },
};
