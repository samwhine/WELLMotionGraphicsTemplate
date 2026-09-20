import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("magnifier", duration, [track("scale", 0, 1, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function MagnifierComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.textColor) }}>
        {String(settings.text)}
      </div>
      <svg
        ref={bind("magnifier")}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        style={{ position: "absolute", right: "18%", top: "22%" }}
      >
        <circle cx={10} cy={10} r={7} fill="rgba(255,255,255,0.06)" stroke={String(settings.color)} strokeWidth={2} />
        <path d="M15 15L21 21" stroke={String(settings.color)} strokeWidth={2.4} strokeLinecap="round" />
      </svg>
    </div>
  );
}

export const magnifierTemplate: MotionTemplate = {
  id: "magnifier",
  name: "Magnifier",
  category: "callouts",
  description: "A magnifying glass pops in and hovers near a detail — a friendly way to say 'look closer'.",
  tags: ["magnifier", "callout", "zoom", "annotation", "search"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "check the details" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 40, min: 18, max: 100, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "color", label: "Glass color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "size", label: "Glass size", type: "slider", group: "Style", default: 80, min: 40, max: 200, step: 4 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.15, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: MagnifierComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size);

    ctx.save();
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);

    const gx = size.width * 0.78;
    const gy = size.height * 0.3;
    ctx.globalAlpha = opacity;
    ctx.translate(gx, gy);
    ctx.scale(scale * (s / 24), scale * (s / 24));
    ctx.strokeStyle = String(settings.color);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(10, 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(15, 15);
    ctx.lineTo(21, 21);
    ctx.stroke();
    ctx.restore();
  },
};
