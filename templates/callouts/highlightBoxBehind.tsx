import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("highlight-box-behind", duration, [track("scaleX", 0, 1, "cubicOut")], delay);
}

function HighlightBoxBehindComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <span className="relative inline-block">
        <span
          ref={bind("highlight-box-behind")}
          className="absolute inset-0"
          style={{ background: String(settings.boxColor), transformOrigin: "left center", margin: `-${fontSize * 0.15}px -${fontSize * 0.25}px` }}
        />
        <span style={{ position: "relative", fontSize, fontWeight: 800, color: String(settings.textColor), padding: `0 ${fontSize * 0.1}px` }}>
          {String(settings.text)}
        </span>
      </span>
    </div>
  );
}

export const highlightBoxBehindTemplate: MotionTemplate = {
  id: "highlight-box-behind",
  name: "Highlight Box Behind",
  category: "callouts",
  description: "A solid color block slides in from the left behind the text, making it pop like a label.",
  tags: ["highlight", "box", "callout", "label", "block"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "NEW DROP" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#0B0C0F" },
    { key: "boxColor", label: "Box color", type: "color", group: "Style", default: "#FFD65B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.9, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: HighlightBoxBehindComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scaleX = Number(frame.scaleX ?? 1);
    const fontSize = Number(settings.fontSize);
    const text = String(settings.text);
    ctx.save();
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    const metrics = ctx.measureText(text);
    const padX = fontSize * 0.25;
    const padY = fontSize * 0.15;
    const w = metrics.width + padX * 2;
    const h = fontSize + padY * 2;
    const left = size.width / 2 - w / 2;
    const top = size.height / 2 - h / 2;

    ctx.fillStyle = String(settings.boxColor);
    ctx.fillRect(left, top, w * scaleX, h);

    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, size.width / 2, size.height / 2);
    ctx.restore();
  },
};
