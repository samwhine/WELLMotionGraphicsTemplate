import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const mark = makeClip("footnote-mark", duration * 0.5, [track("scale", 0, 1, "cubicOut")], delay);
  const note = makeClip("footnote-text", duration, [track("y", 10, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay + duration * 0.4);
  return { mark, note };
}

function FootnoteComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 overflow-hidden px-14">
      <div style={{ fontSize, color: String(settings.textColor) }}>
        {String(settings.text)}
        <span ref={bind("footnote-mark")} style={{ display: "inline-block", verticalAlign: "super", fontSize: fontSize * 0.55, color: String(settings.accentColor), marginLeft: 2 }}>
          {String(settings.markNumber)}
        </span>
      </div>
      <div className="w-full border-t" style={{ borderColor: String(settings.lineColor) }} />
      <div ref={bind("footnote-text")} className="flex w-full items-start gap-2" style={{ fontSize: fontSize * 0.45, color: String(settings.footnoteColor) }}>
        <span style={{ color: String(settings.accentColor) }}>{String(settings.markNumber)}</span>
        <span>{String(settings.footnote)}</span>
      </div>
    </div>
  );
}

export const footnoteTemplate: MotionTemplate = {
  id: "footnote",
  name: "Footnote",
  category: "editorial",
  description: "A superscript marker appears on the text, then its footnote slides up below a rule line.",
  tags: ["footnote", "editorial", "citation", "reference", "text"],
  style: ["Editorial", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Main text", type: "text", group: "Text", default: "Revenue grew 34% year over year" },
    { key: "markNumber", label: "Mark", type: "text", group: "Text", default: "1" },
    { key: "footnote", label: "Footnote", type: "text", group: "Text", default: "Based on unaudited Q3 figures." },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 32, min: 16, max: 64, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "footnoteColor", label: "Footnote color", type: "color", group: "Text", default: "#9AA0AC" },
    { key: "accentColor", label: "Mark color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "lineColor", label: "Rule color", type: "color", group: "Style", default: "rgba(255,255,255,0.15)" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 1.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.2, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { mark, note } = buildClips(settings);
    return { clips: [mark, note], totalDuration: (note.delay ?? 0) + note.duration + 0.4 };
  },
  Component: FootnoteComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { mark, note } = buildClips(settings);
    const mf = sampleClip(mark, t);
    const nf = sampleClip(note, t);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `400 ${fontSize}px Inter, system-ui, sans-serif`;
    const text = String(settings.text);
    const textW = ctx.measureText(text).width;
    const left = size.width / 2 - textW / 2;
    const y1 = size.height * 0.35;
    ctx.fillStyle = String(settings.textColor);
    ctx.fillText(text, left, y1);

    ctx.save();
    ctx.globalAlpha = Number(mf.scale ?? 1);
    ctx.font = `400 ${fontSize * 0.55}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.accentColor);
    ctx.translate(left + textW + 4, y1 - fontSize * 0.3);
    ctx.scale(Number(mf.scale ?? 1), Number(mf.scale ?? 1));
    ctx.fillText(String(settings.markNumber), 0, 0);
    ctx.restore();

    const lineY = size.height * 0.55;
    ctx.strokeStyle = String(settings.lineColor);
    ctx.beginPath();
    ctx.moveTo(size.width * 0.14, lineY);
    ctx.lineTo(size.width * 0.86, lineY);
    ctx.stroke();

    ctx.globalAlpha = Number(nf.opacity ?? 1);
    const noteY = size.height * 0.68 + Number(nf.y ?? 0);
    ctx.font = `400 ${fontSize * 0.45}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.accentColor);
    ctx.fillText(String(settings.markNumber), size.width * 0.14, noteY);
    ctx.fillStyle = String(settings.footnoteColor);
    ctx.fillText(String(settings.footnote), size.width * 0.14 + 16, noteY);
    ctx.restore();
  },
};
