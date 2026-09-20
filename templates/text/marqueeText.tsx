import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function MarqueeTextComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const text = String(settings.text);
  const repeated = `${text}      ${text}      `;
  const offset = -((currentTime * speed) % 100);

  return (
    <div className="flex h-full w-full items-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        style={{
          whiteSpace: "nowrap",
          fontSize: Number(settings.fontSize),
          fontWeight: 700,
          color: String(settings.color),
          transform: `translateX(${offset}%)`,
        }}
      >
        {repeated}
      </div>
    </div>
  );
}

export const marqueeTextTemplate: MotionTemplate = {
  id: "marquee-text",
  name: "Marquee Text",
  category: "text",
  description: "Text scrolls continuously across the frame in a seamless loop — a classic news-ticker banner.",
  tags: ["marquee", "text", "ticker", "loop", "scroll"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "BREAKING NEWS •" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 40, min: 18, max: 100, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 15, min: 5, max: 40, step: 1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 15;
    return { clips: [], totalDuration: 100 / speed };
  },
  Component: MarqueeTextComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.color);
    ctx.textBaseline = "middle";
    const gap = fontSize * 2;
    const textW = ctx.measureText(text).width;
    const unit = textW + gap;
    const offset = ((t * speed * unit) / 100) % unit;
    let x = -offset;
    while (x < size.width) {
      ctx.fillText(text, x, size.height / 2);
      x += unit;
    }
    ctx.restore();
  },
};
