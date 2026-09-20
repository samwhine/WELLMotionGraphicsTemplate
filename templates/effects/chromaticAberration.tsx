import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function ChromaticAberrationComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const offset = Number(settings.offset) * (0.6 + 0.4 * Math.sin(currentTime * speed));
  const shared: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: Number(settings.fontSize),
    fontWeight: 800,
  };
  const text = String(settings.text);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <span style={{ ...shared, color: "#FF3B5C", transform: `translateX(${-offset}px)`, mixBlendMode: "screen" }}>{text}</span>
      <span style={{ ...shared, color: "#3BE0FF", transform: `translateX(${offset}px)`, mixBlendMode: "screen" }}>{text}</span>
      <span style={{ ...shared, color: "#5BE07A", transform: `translateY(${offset * 0.5}px)`, mixBlendMode: "screen" }}>{text}</span>
    </div>
  );
}

export const chromaticAberrationTemplate: MotionTemplate = {
  id: "chromatic-aberration",
  name: "Chromatic Aberration",
  category: "effects",
  description: "RGB channels stay subtly split and pulse gently — a lens-distortion look for a digital, edgy tone.",
  tags: ["chromatic aberration", "rgb", "effect", "loop", "digital"],
  style: ["Glitch", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "SIGNAL" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "offset", label: "Offset amount", type: "slider", group: "Animation", default: 3, min: 1, max: 10, step: 0.5 },
    { key: "speed", label: "Pulse speed", type: "slider", group: "Animation", default: 3, min: 0.5, max: 8, step: 0.5 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 3;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: ChromaticAberrationComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const offset = Number(settings.offset) * (0.6 + 0.4 * Math.sin(t * speed));
    const text = String(settings.text);
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "#FF3B5C";
    ctx.fillText(text, cx - offset, cy);
    ctx.fillStyle = "#3BE0FF";
    ctx.fillText(text, cx + offset, cy);
    ctx.fillStyle = "#5BE07A";
    ctx.fillText(text, cx, cy + offset * 0.5);
    ctx.restore();
  },
};
