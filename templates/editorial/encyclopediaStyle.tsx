import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("encyclopedia", duration, [track("opacity", 0, 1, "easeOut")], delay);
}

function EncyclopediaStyleComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div
      ref={bind("encyclopedia")}
      className="flex h-full w-full flex-col items-start justify-center gap-2 overflow-hidden px-16"
      style={{ background: String(settings.pageColor) }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ fontFamily: "Georgia, serif", fontSize, fontWeight: 700, color: String(settings.termColor) }}>{String(settings.term)}</span>
        <span
          style={{
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: fontSize * 0.35,
            color: String(settings.tagColor),
            border: `1px solid ${String(settings.tagColor)}`,
            borderRadius: 4,
            padding: "2px 8px",
          }}
        >
          {String(settings.category)}
        </span>
      </div>
      <div style={{ width: "70%", height: 1, background: String(settings.lineColor) }} />
      <div style={{ fontFamily: "Georgia, serif", fontSize: fontSize * 0.48, color: String(settings.bodyColor), lineHeight: 1.5, maxWidth: "80%" }}>
        {String(settings.body)}
      </div>
    </div>
  );
}

export const encyclopediaStyleTemplate: MotionTemplate = {
  id: "encyclopedia-style",
  name: "Encyclopedia Style",
  category: "editorial",
  description: "A formal reference entry fades in with a term, category tag, and body text — authoritative and clean.",
  tags: ["encyclopedia", "reference", "editorial", "formal", "entry"],
  style: ["Editorial", "Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "term", label: "Term", type: "text", group: "Text", default: "Renaissance" },
    { key: "category", label: "Category tag", type: "text", group: "Text", default: "HISTORY" },
    { key: "body", label: "Body text", type: "text", group: "Text", default: "A period of European cultural rebirth from the 14th to 17th century." },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 42, min: 20, max: 84, step: 2 },
    { key: "termColor", label: "Term color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "tagColor", label: "Tag color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "bodyColor", label: "Body color", type: "color", group: "Style", default: "rgba(11,12,15,0.7)" },
    { key: "lineColor", label: "Rule color", type: "color", group: "Style", default: "rgba(11,12,15,0.2)" },
    { key: "pageColor", label: "Page color", type: "color", group: "Style", default: "#F1EBDD" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: EncyclopediaStyleComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const left = size.width * 0.14;
    let y = size.height * 0.35;

    ctx.save();
    ctx.fillStyle = String(settings.pageColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
    ctx.textAlign = "left";
    ctx.font = `700 ${fontSize}px Georgia, serif`;
    ctx.fillStyle = String(settings.termColor);
    ctx.fillText(String(settings.term), left, y);

    const termW = ctx.measureText(String(settings.term)).width;
    ctx.font = `400 ${fontSize * 0.35}px Inter, system-ui, sans-serif`;
    const tag = String(settings.category);
    const tagW = ctx.measureText(tag).width + 16;
    const tagX = left + termW + 14;
    ctx.strokeStyle = String(settings.tagColor);
    ctx.strokeRect(tagX, y - fontSize * 0.35, tagW, fontSize * 0.42);
    ctx.fillStyle = String(settings.tagColor);
    ctx.fillText(tag, tagX + 8, y - fontSize * 0.14);

    y += fontSize * 0.55;
    ctx.strokeStyle = String(settings.lineColor);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + size.width * 0.5, y);
    ctx.stroke();

    y += fontSize * 0.5;
    ctx.font = `400 ${fontSize * 0.48}px Georgia, serif`;
    ctx.fillStyle = String(settings.bodyColor);
    ctx.fillText(String(settings.body), left, y, size.width * 0.72);
    ctx.restore();
  },
};
