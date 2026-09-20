import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("duotone", duration, [track("opacity", 0, 1, "easeOut")], delay);
}

function DuotoneComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div
      ref={bind("duotone")}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${String(settings.shadowColor)}, ${String(settings.highlightColor)})` }}
    >
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.highlightColor), mixBlendMode: "overlay" }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const duotoneTemplate: MotionTemplate = {
  id: "duotone-effect",
  name: "Duotone",
  category: "effects",
  description: "A two-tone gradient wash fades in behind text with a blended overlay — a bold duotone photo-filter look.",
  tags: ["duotone", "effect", "color", "tone", "filter"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "DUOTONE" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "shadowColor", label: "Shadow color", type: "color", group: "Style", default: "#1A0B3D" },
    { key: "highlightColor", label: "Highlight color", type: "color", group: "Style", default: "#FF3B9A" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 1.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: DuotoneComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    const gradient = ctx.createLinearGradient(0, 0, size.width, size.height);
    gradient.addColorStop(0, String(settings.shadowColor));
    gradient.addColorStop(1, String(settings.highlightColor));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);

    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = String(settings.highlightColor);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);
    ctx.restore();
  },
};
