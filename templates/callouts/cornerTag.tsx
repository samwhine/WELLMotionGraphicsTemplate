import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("corner-tag", duration, [track("x", 60, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function CornerTagComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        ref={bind("corner-tag")}
        style={{
          position: "absolute",
          top: fontSize * 0.8,
          right: -fontSize * 1.5,
          background: String(settings.tagColor),
          color: String(settings.textColor),
          fontSize: fontSize * 0.6,
          fontWeight: 700,
          padding: `${fontSize * 0.3}px ${fontSize * 2}px`,
          transform: "rotate(45deg)",
          textAlign: "center",
          boxShadow: "0 4px 10px rgba(0,0,0,0.3)",
        }}
      >
        {String(settings.label)}
      </div>
    </div>
  );
}

export const cornerTagTemplate: MotionTemplate = {
  id: "corner-tag",
  name: "Corner Tag",
  category: "callouts",
  description: "A diagonal ribbon tag slides into the corner of the frame — for sale badges and status labels.",
  tags: ["tag", "ribbon", "callout", "badge", "corner"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "label", label: "Label", type: "text", group: "Text", default: "NEW" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 28, min: 14, max: 56, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "tagColor", label: "Tag color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: CornerTagComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const x = Number(frame.x ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const label = String(settings.label);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(size.width - fontSize * 2 + x, fontSize * 3.2);
    ctx.rotate((45 * Math.PI) / 180);
    ctx.font = `700 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(label).width;
    const padX = fontSize * 2;
    const padY = fontSize * 0.3;
    const w = textW + padX * 2;
    const h = fontSize * 0.6 + padY * 2;
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = String(settings.tagColor);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, 0);
    ctx.restore();
  },
};
