import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function splitOffset(seconds: number, delay: number, duration: number, maxOffset: number) {
  const local = seconds - delay;
  if (local < 0 || local > duration) return 0;
  const half = duration / 2;
  const p = local < half ? local / half : 1 - (local - half) / half;
  return p * maxOffset;
}

function RgbSplitComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const offset = splitOffset(currentTime, Number(settings.delay), Number(settings.duration), Number(settings.maxOffset));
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
      <span style={{ ...shared, color: String(settings.color) }}>{text}</span>
    </div>
  );
}

export const rgbSplitTransitionTemplate: MotionTemplate = {
  id: "rgb-split-transition",
  name: "RGB Split",
  category: "transitions",
  description: "A quick chromatic-split punch snaps the frame apart and back together — a fast glitch beat.",
  tags: ["rgb split", "transition", "glitch", "chromatic aberration", "digital"],
  style: ["Glitch", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "GLITCH" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "maxOffset", label: "Split amount", type: "slider", group: "Animation", default: 14, min: 4, max: 32, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 0.7, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: RgbSplitComponent,
  drawFrame: (ctx, settings, t, size) => {
    const offset = splitOffset(t, Number(settings.delay), Number(settings.duration), Number(settings.maxOffset));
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
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = String(settings.color);
    ctx.fillText(text, cx, cy);
    ctx.restore();
  },
};
