import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function TerminalTextComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const text = String(settings.text);
  const charsPerSecond = Number(settings.speed);
  const visibleChars = Math.min(text.length, Math.floor(currentTime * charsPerSecond));
  const cursorOn = Math.floor(currentTime * 2) % 2 === 0;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: Number(settings.fontSize),
          color: String(settings.color),
          background: String(settings.backgroundColor),
          padding: `${Number(settings.fontSize) * 0.6}px ${Number(settings.fontSize) * 0.8}px`,
          borderRadius: 8,
          border: `1px solid ${String(settings.borderColor)}`,
        }}
      >
        <span style={{ color: String(settings.promptColor) }}>{"> "}</span>
        {text.slice(0, visibleChars)}
        <span style={{ opacity: cursorOn ? 1 : 0 }}>▍</span>
      </div>
    </div>
  );
}

export const terminalTextTemplate: MotionTemplate = {
  id: "terminal-text",
  name: "Terminal Text",
  category: "text",
  description: "Text types out inside a terminal-style box with a blinking cursor — a coding, hacker aesthetic.",
  tags: ["terminal", "text", "code", "digital", "typewriter"],
  style: ["Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "npm run build" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 28, min: 14, max: 60, step: 1 },
    { key: "color", label: "Text color", type: "color", group: "Text", default: "#5BE07A" },
    { key: "promptColor", label: "Prompt color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "borderColor", label: "Border color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "speed", label: "Chars per second", type: "slider", group: "Animation", default: 14, min: 4, max: 30, step: 1 },
  ],
  render: (settings) => {
    const text = String(settings.text);
    const speed = Number(settings.speed) || 14;
    return { clips: [], totalDuration: text.length / speed + 1 };
  },
  Component: TerminalTextComponent,
  drawFrame: (ctx, settings, t, size) => {
    const text = String(settings.text);
    const speed = Number(settings.speed);
    const visibleChars = Math.min(text.length, Math.floor(t * speed));
    const cursorOn = Math.floor(t * 2) % 2 === 0;
    const fontSize = Number(settings.fontSize);
    const display = `> ${text.slice(0, visibleChars)}${cursorOn ? "\u258C" : ""}`;

    ctx.save();
    ctx.font = `400 ${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;
    const textW = ctx.measureText(`> ${text}\u258C`).width;
    const padX = fontSize * 0.8;
    const padY = fontSize * 0.6;
    const w = textW + padX * 2;
    const h = fontSize * 1.3 + padY * 2;
    const x = size.width / 2 - w / 2;
    const y = size.height / 2 - h / 2;

    ctx.fillStyle = String(settings.backgroundColor);
    ctx.strokeStyle = String(settings.borderColor);
    const r = 8;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = String(settings.color);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(display, x + padX, y + h / 2);
    ctx.restore();
  },
};
