import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const quote = makeClip("quote-text", duration, [track("y", 16, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
  const author = makeClip(
    "quote-author",
    duration * 0.8,
    [track("y", 10, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")],
    delay + duration * 0.5
  );
  return { quote, author };
}

function QuoteCardComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 overflow-hidden px-16 text-center">
      <div
        ref={bind("quote-text")}
        style={{ fontSize: Number(settings.fontSize), fontWeight: 600, color: String(settings.color), lineHeight: 1.3 }}
      >
        &ldquo;{String(settings.quote)}&rdquo;
      </div>
      <div
        ref={bind("quote-author")}
        style={{ fontSize: Number(settings.fontSize) * 0.4, color: String(settings.authorColor), letterSpacing: "0.02em" }}
      >
        — {String(settings.author)}
      </div>
    </div>
  );
}

export const quoteCardTemplate: MotionTemplate = {
  id: "quote-card",
  name: "Quote Card",
  category: "editorial",
  description: "A quote fades and lifts into place, then its attribution follows a beat later.",
  tags: ["quote", "editorial", "citation", "text"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "quote", label: "Quote", type: "text", group: "Text", default: "Make it simple, but significant." },
    { key: "author", label: "Attribution", type: "text", group: "Text", default: "Don Draper" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 48, min: 20, max: 96, step: 2 },
    { key: "color", label: "Quote color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "authorColor", label: "Attribution color", type: "color", group: "Text", default: "#9AA0AC" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.3, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { quote, author } = buildClips(settings);
    const totalDuration = (author.delay ?? 0) + author.duration + 0.6;
    return { clips: [quote, author], totalDuration };
  },
  Component: QuoteCardComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { quote, author } = buildClips(settings);
    const qf = sampleClip(quote, t);
    const af = sampleClip(author, t);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.globalAlpha = Number(qf.opacity ?? 1);
    ctx.fillStyle = String(settings.color);
    ctx.fillText(`\u201C${String(settings.quote)}\u201D`, size.width / 2, size.height / 2 - fontSize * 0.5 + Number(qf.y ?? 0));
    ctx.font = `400 ${fontSize * 0.4}px Inter, system-ui, sans-serif`;
    ctx.globalAlpha = Number(af.opacity ?? 1);
    ctx.fillStyle = String(settings.authorColor);
    ctx.fillText(`— ${String(settings.author)}`, size.width / 2, size.height / 2 + fontSize * 0.7 + Number(af.y ?? 0));
    ctx.restore();
  },
};
