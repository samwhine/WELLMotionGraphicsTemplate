import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("label-tag", duration, [track("x", -16, 0, "cubicOut"), track("opacity", 0, 1, "easeOut"), track("scale", 0.9, 1, "cubicOut")], delay);
}

function LabelTagComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        ref={bind("label-tag")}
        style={{
          background: String(settings.tagColor),
          color: String(settings.textColor),
          fontSize,
          fontWeight: 600,
          padding: `${fontSize * 0.35}px ${fontSize * 0.7}px`,
          borderRadius: 999,
          display: "inline-flex",
          alignItems: "center",
          gap: fontSize * 0.3,
        }}
      >
        <span style={{ width: fontSize * 0.35, height: fontSize * 0.35, borderRadius: "50%", background: String(settings.textColor), opacity: 0.7 }} />
        {String(settings.label)}
      </div>
    </div>
  );
}

export const labelTagTemplate: MotionTemplate = {
  id: "label-tag",
  name: "Label Tag",
  category: "callouts",
  description: "A small pill-shaped label slides in with a dot marker — for tagging features, prices, or categories.",
  tags: ["label", "tag", "callout", "pill", "annotation"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "label", label: "Label", type: "text", group: "Text", default: "New feature" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 22, min: 14, max: 48, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#FFFFFF" },
    { key: "tagColor", label: "Tag color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: LabelTagComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const x = Number(frame.x ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const scale = Number(frame.scale ?? 1);
    const fontSize = Number(settings.fontSize);
    const label = String(settings.label);

    ctx.save();
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    const dotGap = fontSize * 0.3;
    const dotSize = fontSize * 0.35;
    const textW = ctx.measureText(label).width;
    const padX = fontSize * 0.7;
    const padY = fontSize * 0.35;
    const w = dotSize + dotGap + textW + padX * 2;
    const h = fontSize + padY * 2;
    const cx = size.width / 2 + x;
    const cy = size.height / 2;

    ctx.globalAlpha = opacity;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    const left = cx - w / 2;
    const top = cy - h / 2;
    ctx.fillStyle = String(settings.tagColor);
    const r = h / 2;
    ctx.beginPath();
    ctx.moveTo(left + r, top);
    ctx.arcTo(left + w, top, left + w, top + h, r);
    ctx.arcTo(left + w, top + h, left, top + h, r);
    ctx.arcTo(left, top + h, left, top, r);
    ctx.arcTo(left, top, left + w, top, r);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = String(settings.textColor);
    ctx.globalAlpha = opacity * 0.7;
    ctx.beginPath();
    ctx.arc(left + padX + dotSize / 2, cy, dotSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = opacity;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, left + padX + dotSize + dotGap, cy);
    ctx.restore();
  },
};
