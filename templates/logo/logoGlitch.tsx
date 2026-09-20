import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { sampleTrack, Track } from "@/lib/motion/keyframes";

function jitterTrack(intensity: number): Track {
  return {
    property: "x",
    keyframes: [
      { time: 0, value: -intensity },
      { time: 0.15, value: intensity * 0.7, easing: "linear" },
      { time: 0.3, value: -intensity * 0.4, easing: "linear" },
      { time: 0.45, value: intensity * 0.3, easing: "linear" },
      { time: 0.6, value: 0, easing: "linear" },
      { time: 1, value: 0 },
    ],
  };
}

function sampleOffset(seconds: number, duration: number, intensity: number) {
  const t = duration <= 0 ? 1 : Math.min(1, Math.max(0, seconds / duration));
  return Number(sampleTrack(jitterTrack(intensity), t));
}

function LogoGlitchComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const delay = Number(settings.delay);
  const duration = Number(settings.duration);
  const local = currentTime - delay;
  const offset = local >= 0 ? sampleOffset(local, duration, Number(settings.intensity)) : 0;
  const opacity = local >= 0 ? Math.min(1, local / 0.1) : 0;
  const shared: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: Number(settings.fontSize),
    fontWeight: 800,
    letterSpacing: "-0.02em",
  };
  const text = String(settings.text);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor), opacity }}>
      <span style={{ ...shared, color: "#FF3B5C", transform: `translateX(${-offset}px)`, mixBlendMode: "screen" }}>{text}</span>
      <span style={{ ...shared, color: "#3BE0FF", transform: `translateX(${offset}px)`, mixBlendMode: "screen" }}>{text}</span>
      <span style={{ ...shared, color: String(settings.color) }}>{text}</span>
    </div>
  );
}

export const logoGlitchTemplate: MotionTemplate = {
  id: "logo-glitch",
  name: "Logo Glitch",
  category: "logo",
  description: "A wordmark glitches in with a chromatic split, then settles clean and stable — a digital brand intro.",
  tags: ["logo", "brand", "glitch", "digital", "wordmark"],
  style: ["Glitch", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "intensity", label: "Split amount", type: "slider", group: "Animation", default: 6, min: 2, max: 16, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: LogoGlitchComponent,
  drawFrame: (ctx, settings, t, size) => {
    const delay = Number(settings.delay);
    const duration = Number(settings.duration);
    const local = t - delay;
    const offset = local >= 0 ? sampleOffset(local, duration, Number(settings.intensity)) : 0;
    const opacity = local >= 0 ? Math.min(1, local / 0.1) : 0;
    const text = String(settings.text);
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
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
