import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(): Track[] {
  return [
    { property: "scale", keyframes: [{ time: 0, value: 1.8 }, { time: 0.5, value: 0.95, easing: "cubicIn" }, { time: 0.65, value: 1.04, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.45, value: 1, easing: "linear" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("logo-stamp", duration, buildTracks(), delay);
}

function LogoStampComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        ref={bind("logo-stamp")}
        style={{
          fontSize: Number(settings.fontSize),
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: String(settings.color),
          border: `${Math.max(2, Number(settings.fontSize) * 0.04)}px solid ${String(settings.color)}`,
          padding: `${Number(settings.fontSize) * 0.2}px ${Number(settings.fontSize) * 0.4}px`,
        }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const logoStampTemplate: MotionTemplate = {
  id: "logo-stamp",
  name: "Logo Stamp",
  category: "logo",
  description: "A boxed wordmark slams down from oversized to normal with an impact settle — a bold brand stamp.",
  tags: ["logo", "brand", "stamp", "impact", "wordmark"],
  style: ["Playful", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.25, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: LogoStampComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const text = String(settings.text);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(text).width;
    const padX = fontSize * 0.4;
    const padY = fontSize * 0.2;
    const w = textW + padX * 2;
    const h = fontSize + padY * 2;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale, scale);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = Math.max(2, fontSize * 0.04);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = String(settings.color);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 0);
    ctx.restore();
  },
};
