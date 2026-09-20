import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const bar = makeClip("magazine-bar", duration * 0.5, [track("scaleY", 0, 1, "cubicOut")], delay);
  const text = makeClip("magazine-text", duration, [track("x", -14, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay + duration * 0.15);
  return { bar, text };
}

function MagazineHighlightComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-16">
      <div className="flex items-stretch gap-5" style={{ maxWidth: "80%" }}>
        <div ref={bind("magazine-bar")} style={{ width: 6, background: String(settings.accentColor), transformOrigin: "top center" }} />
        <div
          ref={bind("magazine-text")}
          style={{
            fontFamily: "Georgia, serif",
            fontStyle: "italic",
            fontSize: Number(settings.fontSize),
            fontWeight: 700,
            color: String(settings.textColor),
            lineHeight: 1.3,
          }}
        >
          {String(settings.text)}
        </div>
      </div>
    </div>
  );
}

export const magazineHighlightTemplate: MotionTemplate = {
  id: "magazine-highlight",
  name: "Magazine Highlight",
  category: "editorial",
  description: "A glossy italic pull-quote slides in beside a colored accent bar that draws down first.",
  tags: ["magazine", "highlight", "editorial", "quote", "pull quote"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Quote", type: "text", group: "Text", default: "The bold choice always wins." },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 38, min: 18, max: 72, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "accentColor", label: "Accent color", type: "color", group: "Style", default: "#FF5B7A" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { bar, text } = buildClips(settings);
    return { clips: [bar, text], totalDuration: (text.delay ?? 0) + text.duration + 0.4 };
  },
  Component: MagazineHighlightComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { bar, text } = buildClips(settings);
    const bf = sampleClip(bar, t);
    const tf = sampleClip(text, t);
    const fontSize = Number(settings.fontSize);
    const quote = String(settings.text);

    ctx.save();
    ctx.font = `italic 700 ${fontSize}px Georgia, serif`;
    const maxWidth = size.width * 0.6;
    const barX = size.width / 2 - maxWidth / 2 - 24;
    const barH = fontSize * 2;
    const top = size.height / 2 - barH / 2;

    ctx.save();
    ctx.translate(barX, top);
    ctx.scale(1, Number(bf.scaleY ?? 1));
    ctx.fillStyle = String(settings.accentColor);
    ctx.fillRect(0, 0, 6, barH);
    ctx.restore();

    ctx.globalAlpha = Number(tf.opacity ?? 1);
    const xOff = Number(tf.x ?? 0);
    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(quote, barX + 24 + xOff, size.height / 2, maxWidth);
    ctx.restore();
  },
};
