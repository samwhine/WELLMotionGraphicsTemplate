import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("article-highlight-bar", duration, [track("scaleX", 0, 1, "cubicOut")], delay);
}

function ArticleHighlightComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full flex-col items-start justify-center gap-2 overflow-hidden px-16" style={{ background: String(settings.pageColor) }}>
      <div style={{ fontFamily: "Inter, system-ui, sans-serif", fontSize: Number(settings.fontSize) * 0.4, fontWeight: 700, color: String(settings.kickerColor), letterSpacing: "0.08em", textTransform: "uppercase" }}>
        {String(settings.kicker)}
      </div>
      <div style={{ position: "relative", maxWidth: "78%" }}>
        <span
          ref={bind("article-highlight-bar")}
          className="absolute inset-y-0 left-0"
          style={{ width: "100%", background: String(settings.highlightColor), opacity: 0.45, transformOrigin: "left center", borderRadius: 3 }}
        />
        <span style={{ position: "relative", fontFamily: "Inter, system-ui, sans-serif", fontSize: Number(settings.fontSize), fontWeight: 500, color: String(settings.textColor), lineHeight: 1.4 }}>
          {String(settings.text)}
        </span>
      </div>
    </div>
  );
}

export const articleHighlightTemplate: MotionTemplate = {
  id: "article-highlight",
  name: "Article Highlight",
  category: "editorial",
  description: "A sans-serif article kicker leads into a highlighted passage — clean, modern web-editorial style.",
  tags: ["article", "highlight", "editorial", "web", "text"],
  style: ["Editorial", "Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "kicker", label: "Kicker label", type: "text", group: "Text", default: "Opinion" },
    { key: "text", label: "Highlighted text", type: "text", group: "Text", default: "The best ideas rarely arrive fully formed." },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 34, min: 18, max: 64, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "kickerColor", label: "Kicker color", type: "color", group: "Text", default: "#5B8CFF" },
    { key: "highlightColor", label: "Highlight color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "pageColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.3, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: ArticleHighlightComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scaleX = Number(frame.scaleX ?? 1);
    const fontSize = Number(settings.fontSize);
    const left = size.width * 0.14;
    let y = size.height * 0.4;

    ctx.save();
    ctx.fillStyle = String(settings.pageColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.textAlign = "left";
    ctx.font = `700 ${fontSize * 0.4}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.kickerColor);
    ctx.fillText(String(settings.kicker).toUpperCase(), left, y - fontSize * 0.8);

    ctx.font = `500 ${fontSize}px Inter, system-ui, sans-serif`;
    const text = String(settings.text);
    const metrics = ctx.measureText(text);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = String(settings.highlightColor);
    ctx.fillRect(left, y - fontSize * 0.65, Math.min(metrics.width, size.width * 0.72) * scaleX, fontSize * 1.3);
    ctx.globalAlpha = 1;
    ctx.fillStyle = String(settings.textColor);
    ctx.fillText(text, left, y, size.width * 0.72);
    ctx.restore();
  },
};
