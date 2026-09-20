import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(): Track[] {
  return [
    { property: "scale", keyframes: [{ time: 0, value: 0.9 }, { time: 1, value: 1, easing: "cubicOut" }] },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1, easing: "easeOut" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("logo-reveal", duration, buildTracks(), delay);
}

function LogoRevealComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        ref={bind("logo-reveal")}
        style={{
          fontSize: Number(settings.fontSize),
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: String(settings.color),
          filter: `drop-shadow(0 0 ${Number(settings.glow)}px ${String(settings.color)}66)`,
        }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const logoRevealTemplate: MotionTemplate = {
  id: "logo-reveal",
  name: "Logo Reveal",
  category: "logo",
  description: "A wordmark scales and fades in cleanly with a soft glow — a simple, confident brand intro.",
  tags: ["logo", "brand", "reveal", "wordmark", "intro"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 72, min: 28, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "glow", label: "Glow amount", type: "slider", group: "Style", default: 16, min: 0, max: 40, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.5 };
  },
  Component: LogoRevealComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
    ctx.shadowColor = String(settings.color);
    ctx.shadowBlur = Number(settings.glow);
    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale, scale);
    ctx.fillText(String(settings.text), 0, 0);
    ctx.restore();
  },
};
