import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function CursorBlinkComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const period = Number(settings.blinkPeriod);
  const on = (currentTime % period) / period < 0.5;
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-14">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          background: String(settings.fieldColor),
          borderRadius: 10,
          padding: `${fontSize * 0.5}px ${fontSize * 0.7}px`,
          width: "100%",
          maxWidth: 360,
        }}
      >
        <span style={{ fontSize, color: String(settings.textColor) }}>{String(settings.text)}</span>
        <span style={{ width: 2, height: fontSize * 1.1, background: String(settings.cursorColor), opacity: on ? 1 : 0 }} />
      </div>
    </div>
  );
}

export const cursorBlinkTemplate: MotionTemplate = {
  id: "cursor-blink",
  name: "Cursor Blink",
  category: "data",
  description: "A blinking text caret sits beside typed text in an input field — a live typing/focus indicator.",
  tags: ["cursor", "caret", "input", "ui", "loop", "data"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "Type here" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 24, min: 14, max: 44, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "cursorColor", label: "Cursor color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "fieldColor", label: "Field color", type: "color", group: "Style", default: "#16171B" },
    { key: "blinkPeriod", label: "Blink period", type: "slider", group: "Animation", default: 1, min: 0.5, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const period = Number(settings.blinkPeriod) || 1;
    return { clips: [], totalDuration: period };
  },
  Component: CursorBlinkComponent,
  drawFrame: (ctx, settings, t, size) => {
    const period = Number(settings.blinkPeriod);
    const on = (t % period) / period < 0.5;
    const fontSize = Number(settings.fontSize);
    const text = String(settings.text);

    ctx.save();
    ctx.font = `400 ${fontSize}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(text).width;
    const padX = fontSize * 0.7;
    const padY = fontSize * 0.5;
    const w = Math.min(360, textW + padX * 2 + 20);
    const h = fontSize + padY * 2;
    const left = size.width / 2 - w / 2;
    const top = size.height / 2 - h / 2;

    ctx.fillStyle = String(settings.fieldColor);
    roundRect(ctx, left, top, w, h, 10);
    ctx.fill();

    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, left + padX, size.height / 2);

    if (on) {
      ctx.fillStyle = String(settings.cursorColor);
      ctx.fillRect(left + padX + textW + 4, size.height / 2 - fontSize * 0.55, 2, fontSize * 1.1);
    }
    ctx.restore();
  },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
