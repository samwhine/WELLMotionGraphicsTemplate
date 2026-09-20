import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const mark = makeClip("editorial-quote-mark", duration * 0.5, [track("opacity", 0, 1, "linear"), track("scale", 0.7, 1, "cubicOut")], delay);
  const text = makeClip("editorial-quote-text", duration, [track("opacity", 0, 1, "easeOut")], delay + duration * 0.2);
  const attr = makeClip("editorial-quote-attr", duration * 0.4, [track("opacity", 0, 1, "linear")], delay + duration * 0.7);
  return { mark, text, attr };
}

function EditorialQuoteComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-4 overflow-hidden px-16 text-center">
      <div
        ref={bind("editorial-quote-mark")}
        style={{ position: "absolute", top: "18%", fontFamily: "Georgia, serif", fontSize: fontSize * 3, color: String(settings.accentColor), opacity: 0.15 }}
      >
        &ldquo;
      </div>
      <div ref={bind("editorial-quote-text")} style={{ fontFamily: "Georgia, serif", fontSize, fontWeight: 400, fontStyle: "italic", color: String(settings.textColor), lineHeight: 1.4, maxWidth: "85%" }}>
        {String(settings.quote)}
      </div>
      <div ref={bind("editorial-quote-attr")} style={{ fontFamily: "Inter, system-ui, sans-serif", fontSize: fontSize * 0.4, color: String(settings.accentColor), letterSpacing: "0.04em", textTransform: "uppercase" }}>
        {String(settings.author)}
      </div>
    </div>
  );
}

export const editorialQuoteTemplate: MotionTemplate = {
  id: "editorial-quote",
  name: "Editorial Quote",
  category: "editorial",
  description: "A large italic serif quote fades in over a faint oversized quotation mark, with an attribution below.",
  tags: ["quote", "editorial", "serif", "attribution", "text"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "quote", label: "Quote", type: "text", group: "Text", default: "Simplicity is the ultimate sophistication." },
    { key: "author", label: "Author", type: "text", group: "Text", default: "Leonardo da Vinci" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 42, min: 20, max: 84, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "accentColor", label: "Accent color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.4, max: 2, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { mark, text, attr } = buildClips(settings);
    return { clips: [mark, text, attr], totalDuration: (attr.delay ?? 0) + attr.duration + 0.4 };
  },
  Component: EditorialQuoteComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { mark, text, attr } = buildClips(settings);
    const mf = sampleClip(mark, t);
    const tf = sampleClip(text, t);
    const af = sampleClip(attr, t);
    const fontSize = Number(settings.fontSize);

    ctx.save();
    ctx.textAlign = "center";
    ctx.globalAlpha = Number(mf.opacity ?? 1) * 0.15;
    ctx.font = `700 ${fontSize * 3}px Georgia, serif`;
    ctx.fillStyle = String(settings.accentColor);
    ctx.fillText("\u201C", size.width / 2, size.height * 0.32);

    ctx.globalAlpha = Number(tf.opacity ?? 1);
    ctx.font = `italic 400 ${fontSize}px Georgia, serif`;
    ctx.fillStyle = String(settings.textColor);
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.quote), size.width / 2, size.height / 2, size.width * 0.75);

    ctx.globalAlpha = Number(af.opacity ?? 1);
    ctx.font = `400 ${fontSize * 0.4}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.accentColor);
    ctx.fillText(String(settings.author).toUpperCase(), size.width / 2, size.height * 0.72);
    ctx.restore();
  },
};
