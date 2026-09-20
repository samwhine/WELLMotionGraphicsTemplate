import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function TypewrittenDocumentComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const text = String(settings.text);
  const speed = Number(settings.speed);
  const visibleChars = Math.min(text.length, Math.floor(currentTime * speed));
  const cursorOn = Math.floor(currentTime * 2) % 2 === 0;
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-14" style={{ background: String(settings.pageColor) }}>
      <div style={{ fontFamily: "var(--font-mono)", fontSize, color: String(settings.textColor), lineHeight: 1.6, maxWidth: "80%", whiteSpace: "pre-wrap" }}>
        {text.slice(0, visibleChars)}
        <span style={{ opacity: cursorOn ? 1 : 0 }}>▍</span>
      </div>
    </div>
  );
}

export const typewrittenDocumentTemplate: MotionTemplate = {
  id: "typewritten-document",
  name: "Typewritten Document",
  category: "editorial",
  description: "A monospace document types itself out with a blinking cursor — a personal letter or memo feel.",
  tags: ["typewriter", "document", "editorial", "monospace", "letter"],
  style: ["Retro", "Editorial"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "Dear team,\n\nThe project is ahead of schedule." },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 26, min: 14, max: 48, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#0B0C0F" },
    { key: "pageColor", label: "Page color", type: "color", group: "Style", default: "#F1EBDD" },
    { key: "speed", label: "Chars per second", type: "slider", group: "Animation", default: 16, min: 4, max: 40, step: 1 },
  ],
  render: (settings) => {
    const text = String(settings.text);
    const speed = Number(settings.speed) || 16;
    return { clips: [], totalDuration: text.length / speed + 1 };
  },
  Component: TypewrittenDocumentComponent,
  drawFrame: (ctx, settings, t, size) => {
    const text = String(settings.text);
    const speed = Number(settings.speed);
    const visibleChars = Math.min(text.length, Math.floor(t * speed));
    const cursorOn = Math.floor(t * 2) % 2 === 0;
    const fontSize = Number(settings.fontSize);
    const display = text.slice(0, visibleChars) + (cursorOn ? "\u258C" : "");
    const lines = display.split("\n");

    ctx.save();
    ctx.fillStyle = String(settings.pageColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `400 ${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const lineHeight = fontSize * 1.6;
    const startY = size.height / 2 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, i) => {
      ctx.fillText(line, size.width * 0.14, startY + i * lineHeight, size.width * 0.72);
    });
    ctx.restore();
  },
};
