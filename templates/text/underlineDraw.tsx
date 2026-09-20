import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("underline-bar", duration, [track("scaleX", 0, 1, "cubicOut")], delay);
}

function UnderlineDrawComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div className="relative inline-block pb-2">
        <span style={{ fontSize, fontWeight: 700, color: String(settings.textColor) }}>{String(settings.text)}</span>
        <span
          ref={bind("underline-bar")}
          className="absolute bottom-0 left-0"
          style={{
            width: "100%",
            height: Math.max(2, fontSize * 0.07),
            background: String(settings.lineColor),
            transformOrigin: "left center",
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
}

export const underlineDrawTemplate: MotionTemplate = {
  id: "underline-draw",
  name: "Underline Draw",
  category: "text",
  description: "A clean underline draws itself beneath the text, left to right — a simple, editorial emphasis.",
  tags: ["text", "underline", "emphasis", "editorial"],
  style: ["Minimal", "Editorial", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "this matters" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 60, min: 24, max: 140, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "lineColor", label: "Line color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.2, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: UnderlineDrawComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scaleX = Number(frame.scaleX ?? 1);
    const fontSize = Number(settings.fontSize);
    const text = String(settings.text);
    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const metrics = ctx.measureText(text);
    const left = size.width / 2 - metrics.width / 2;
    const top = size.height / 2;
    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, left, top);
    const lineY = top + fontSize * 0.6;
    const lineH = Math.max(2, fontSize * 0.07);
    ctx.fillStyle = String(settings.lineColor);
    ctx.fillRect(left, lineY, metrics.width * scaleX, lineH);
    ctx.restore();
  },
};
