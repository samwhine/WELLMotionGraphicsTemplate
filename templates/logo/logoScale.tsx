import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("logo-scale", duration, [track("scale", 3.5, 1, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function LogoScaleComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        ref={bind("logo-scale")}
        style={{ fontSize: Number(settings.fontSize), fontWeight: 800, letterSpacing: "-0.02em", color: String(settings.color) }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const logoScaleTemplate: MotionTemplate = {
  id: "logo-scale",
  name: "Logo Scale",
  category: "logo",
  description: "A wordmark starts huge, filling the frame, and scales down to its final compact size — a dramatic reveal.",
  tags: ["logo", "brand", "scale", "wordmark", "reveal"],
  style: ["Cinematic", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 1.8, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: LogoScaleComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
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
