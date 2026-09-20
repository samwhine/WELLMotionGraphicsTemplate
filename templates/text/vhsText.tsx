import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function flicker(seconds: number, seed: number) {
  const a = Math.sin(seconds * 37 + seed) * 43758.5453;
  return a - Math.floor(a);
}

function VhsTextComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const jitter = flicker(currentTime, 1) * 3 - 1.5;
  const trackingLineY = (flicker(currentTime, 2) * 100);
  const shared: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: Number(settings.fontSize),
    fontWeight: 700,
    fontStyle: "italic",
  };
  const text = String(settings.text);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <span style={{ ...shared, color: "#FF3B5C", transform: `translateX(${-2}px)`, mixBlendMode: "screen" }}>{text}</span>
      <span style={{ ...shared, color: "#3BE0FF", transform: `translateX(${2}px)`, mixBlendMode: "screen" }}>{text}</span>
      <span style={{ ...shared, color: String(settings.color), transform: `translateX(${jitter}px)` }}>{text}</span>
      <div
        className="pointer-events-none absolute left-0 right-0"
        style={{ top: `${trackingLineY}%`, height: 2, background: "rgba(255,255,255,0.15)" }}
      />
    </div>
  );
}

export const vhsTextTemplate: MotionTemplate = {
  id: "vhs-text",
  name: "VHS Text",
  category: "text",
  description: "Text with chromatic fringing, jitter, and a flickering tracking line — a nostalgic VHS tape caption.",
  tags: ["vhs", "text", "retro", "glitch", "tape"],
  style: ["Retro", "Glitch"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "PLAY ▶" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 48, min: 20, max: 120, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
  ],
  render: () => ({ clips: [], totalDuration: 1 }),
  Component: VhsTextComponent,
  drawFrame: (ctx, settings, t, size) => {
    const jitter = flicker(t, 1) * 3 - 1.5;
    const trackingLineY = flicker(t, 2) * size.height;
    const text = String(settings.text);
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `italic 700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "#FF3B5C";
    ctx.fillText(text, cx - 2, cy);
    ctx.fillStyle = "#3BE0FF";
    ctx.fillText(text, cx + 2, cy);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = String(settings.color);
    ctx.fillText(text, cx + jitter, cy);
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(0, trackingLineY, size.width, 2);
    ctx.restore();
  },
};
