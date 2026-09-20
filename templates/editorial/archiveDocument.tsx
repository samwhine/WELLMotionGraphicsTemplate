import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const doc = makeClip("archive-doc", duration, [track("opacity", 0, 1, "easeOut"), track("scale", 0.96, 1, "cubicOut")], delay);
  const stamp = makeClip("archive-stamp", duration * 0.5, [track("scale", 1.6, 1, "cubicOut"), track("opacity", 0, 1, "linear")], delay + duration * 0.4);
  return { doc, stamp };
}

function ArchiveDocumentComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div
        ref={bind("archive-doc")}
        style={{
          width: "65%",
          height: "70%",
          background: String(settings.paperColor),
          border: `2px solid ${String(settings.borderColor)}`,
          padding: "8%",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ fontFamily: "Georgia, serif", fontSize: fontSize * 0.5, color: String(settings.textColor), fontWeight: 700 }}>
          {String(settings.title)}
        </div>
        <div style={{ width: "80%", height: 6, background: String(settings.textColor), opacity: 0.3 }} />
        <div style={{ width: "60%", height: 6, background: String(settings.textColor), opacity: 0.3 }} />
        <div style={{ width: "70%", height: 6, background: String(settings.textColor), opacity: 0.3 }} />
      </div>
      <div
        ref={bind("archive-stamp")}
        style={{
          position: "absolute",
          fontFamily: "Georgia, serif",
          fontSize: fontSize * 0.6,
          fontWeight: 800,
          color: String(settings.stampColor),
          border: `3px solid ${String(settings.stampColor)}`,
          borderRadius: 8,
          padding: "6px 16px",
          transform: "rotate(-12deg)",
          textTransform: "uppercase",
          letterSpacing: "0.1em",
        }}
      >
        {String(settings.stampText)}
      </div>
    </div>
  );
}

export const archiveDocumentTemplate: MotionTemplate = {
  id: "archive-document",
  name: "Archive Document",
  category: "editorial",
  description: "An aged document card fades in, then a bold rotated stamp lands on top — a classified, archival look.",
  tags: ["archive", "document", "editorial", "stamp", "vintage"],
  style: ["Editorial", "Retro"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "title", label: "Document title", type: "text", group: "Text", default: "Field Report" },
    { key: "stampText", label: "Stamp text", type: "text", group: "Text", default: "Approved" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 44, min: 20, max: 90, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "paperColor", label: "Paper color", type: "color", group: "Style", default: "#F1EBDD" },
    { key: "borderColor", label: "Border color", type: "color", group: "Style", default: "rgba(11,12,15,0.3)" },
    { key: "stampColor", label: "Stamp color", type: "color", group: "Style", default: "#B33A3A" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 1.8, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { doc, stamp } = buildClips(settings);
    return { clips: [doc, stamp], totalDuration: (stamp.delay ?? 0) + stamp.duration + 0.4 };
  },
  Component: ArchiveDocumentComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { doc, stamp } = buildClips(settings);
    const df = sampleClip(doc, t);
    const sf = sampleClip(stamp, t);
    const fontSize = Number(settings.fontSize);
    const w = size.width * 0.65;
    const h = size.height * 0.7;
    const left = size.width / 2 - w / 2;
    const top = size.height / 2 - h / 2;
    const pad = w * 0.08;

    ctx.save();
    ctx.globalAlpha = Number(df.opacity ?? 1);
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(Number(df.scale ?? 1), Number(df.scale ?? 1));
    ctx.translate(-size.width / 2, -size.height / 2);
    ctx.fillStyle = String(settings.paperColor);
    ctx.strokeStyle = String(settings.borderColor);
    ctx.lineWidth = 2;
    ctx.fillRect(left, top, w, h);
    ctx.strokeRect(left, top, w, h);

    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${fontSize * 0.5}px Georgia, serif`;
    ctx.textAlign = "left";
    ctx.fillText(String(settings.title), left + pad, top + pad + fontSize * 0.4);
    ctx.globalAlpha = 0.3 * Number(df.opacity ?? 1);
    ctx.fillRect(left + pad, top + pad + 30, w * 0.6, 6);
    ctx.fillRect(left + pad, top + pad + 50, w * 0.45, 6);
    ctx.fillRect(left + pad, top + pad + 70, w * 0.5, 6);
    ctx.restore();

    if (Number(sf.opacity ?? 0) > 0.01) {
      ctx.save();
      ctx.globalAlpha = Number(sf.opacity ?? 1);
      ctx.translate(size.width / 2, size.height / 2);
      ctx.rotate((-12 * Math.PI) / 180);
      ctx.scale(Number(sf.scale ?? 1), Number(sf.scale ?? 1));
      ctx.strokeStyle = String(settings.stampColor);
      ctx.lineWidth = 3;
      ctx.font = `800 ${fontSize * 0.6}px Georgia, serif`;
      const text = String(settings.stampText).toUpperCase();
      const textW = ctx.measureText(text).width;
      ctx.strokeRect(-textW / 2 - 16, -fontSize * 0.4, textW + 32, fontSize * 0.7);
      ctx.fillStyle = String(settings.stampColor);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 0, -fontSize * 0.05);
      ctx.restore();
    }
  },
};
