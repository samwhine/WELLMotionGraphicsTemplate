import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("newspaper-text", duration, [track("y", -10, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function NewspaperTextComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden px-14" style={{ background: String(settings.pageColor) }}>
      <div
        ref={bind("newspaper-text")}
        style={{
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: Number(settings.fontSize),
          fontWeight: 900,
          color: String(settings.textColor),
          textAlign: "center",
          lineHeight: 1.05,
          textTransform: "uppercase",
        }}
      >
        {String(settings.headline)}
      </div>
      <div style={{ width: "60%", height: 2, background: String(settings.textColor), opacity: 0.6 }} />
      <div style={{ fontFamily: "Georgia, serif", fontSize: Number(settings.fontSize) * 0.32, color: String(settings.subColor) }}>
        {String(settings.subhead)}
      </div>
    </div>
  );
}

export const newspaperTextTemplate: MotionTemplate = {
  id: "newspaper-text",
  name: "Newspaper Text",
  category: "text",
  description: "A bold serif headline drops into place above a rule line and subhead — classic front-page typography.",
  tags: ["newspaper", "headline", "editorial", "serif", "text"],
  style: ["Editorial", "Retro"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "headline", label: "Headline", type: "text", group: "Text", default: "Breaking News" },
    { key: "subhead", label: "Subhead", type: "text", group: "Text", default: "Full story inside" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 52, min: 24, max: 120, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#0B0C0F" },
    { key: "subColor", label: "Subhead color", type: "color", group: "Text", default: "rgba(11,12,15,0.6)" },
    { key: "pageColor", label: "Page color", type: "color", group: "Style", default: "#F1EBDD" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: NewspaperTextComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.fillStyle = String(settings.pageColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `900 ${fontSize}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.headline).toUpperCase(), size.width / 2, size.height / 2 - fontSize * 0.3 + y, size.width * 0.72);

    ctx.globalAlpha = 0.6 * opacity;
    ctx.fillRect(size.width * 0.2, size.height / 2 + fontSize * 0.35, size.width * 0.6, 2);

    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.subColor);
    ctx.font = `400 ${fontSize * 0.32}px Georgia, serif`;
    ctx.fillText(String(settings.subhead), size.width / 2, size.height / 2 + fontSize * 0.65);
    ctx.restore();
  },
};
