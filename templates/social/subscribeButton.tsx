import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function pulseScale(seconds: number, period: number) {
  const cycle = (seconds % period) / period;
  return 1 + Math.sin(cycle * Math.PI) * 0.08;
}

function SubscribeButtonComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const period = Number(settings.period);
  const scale = pulseScale(currentTime, period);
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        style={{
          background: String(settings.buttonColor),
          color: String(settings.textColor),
          fontSize,
          fontWeight: 700,
          padding: `${fontSize * 0.5}px ${fontSize * 1.2}px`,
          borderRadius: 999,
          transform: `scale(${scale})`,
        }}
      >
        {String(settings.label)}
      </div>
    </div>
  );
}

export const subscribeButtonTemplate: MotionTemplate = {
  id: "subscribe-button",
  name: "Subscribe",
  category: "social",
  description: "A subscribe button gently pulses on a loop to draw the eye — for channel and newsletter CTAs.",
  tags: ["subscribe", "button", "social", "cta", "loop"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "label", label: "Label", type: "text", group: "Text", default: "Subscribe" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 26, min: 16, max: 48, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "buttonColor", label: "Button color", type: "color", group: "Style", default: "#FF3B3B" },
    { key: "period", label: "Pulse interval", type: "slider", group: "Animation", default: 1.4, min: 0.6, max: 3, step: 0.1 },
  ],
  render: (settings) => {
    const period = Number(settings.period) || 1.4;
    return { clips: [], totalDuration: period };
  },
  Component: SubscribeButtonComponent,
  drawFrame: (ctx, settings, t, size) => {
    const period = Number(settings.period);
    const scale = pulseScale(t, period);
    const fontSize = Number(settings.fontSize);
    const label = String(settings.label);

    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(label).width;
    const padX = fontSize * 1.2;
    const padY = fontSize * 0.5;
    const w = (textW + padX * 2) * scale;
    const h = (fontSize + padY * 2) * scale;
    const x = size.width / 2 - w / 2;
    const y = size.height / 2 - h / 2;
    const r = h / 2;

    ctx.fillStyle = String(settings.buttonColor);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${fontSize * scale}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, size.width / 2, size.height / 2);
    ctx.restore();
  },
};
