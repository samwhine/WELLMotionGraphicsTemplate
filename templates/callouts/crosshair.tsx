import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 2.2 }, { time: 0.7, value: 0.95, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
  { property: "rotation", keyframes: [{ time: 0, value: -30 }, { time: 1, value: 0, easing: "cubicOut" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("crosshair", Number(settings.duration), TRACKS, Number(settings.delay));
}

function CrosshairComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.textColor) }}>{String(settings.text)}</div>
      <svg
        ref={bind("crosshair")}
        width={size}
        height={size}
        viewBox="0 0 100 100"
        style={{ position: "absolute", left: `${Number(settings.x)}%`, top: `${Number(settings.y)}%`, transform: "translate(-50%, -50%)" }}
      >
        <circle cx={50} cy={50} r={30} fill="none" stroke={String(settings.color)} strokeWidth={2} />
        <line x1={50} y1={5} x2={50} y2={25} stroke={String(settings.color)} strokeWidth={2} />
        <line x1={50} y1={75} x2={50} y2={95} stroke={String(settings.color)} strokeWidth={2} />
        <line x1={5} y1={50} x2={25} y2={50} stroke={String(settings.color)} strokeWidth={2} />
        <line x1={75} y1={50} x2={95} y2={50} stroke={String(settings.color)} strokeWidth={2} />
        <circle cx={50} cy={50} r={3} fill={String(settings.color)} />
      </svg>
    </div>
  );
}

export const crosshairTemplate: MotionTemplate = {
  id: "crosshair",
  name: "Crosshair",
  category: "callouts",
  description: "A targeting crosshair spins and zooms in to lock onto a point — for a precise, technical callout.",
  tags: ["crosshair", "target", "callout", "lock-on", "digital"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Background text", type: "text", group: "Text", default: "target acquired" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 32, min: 16, max: 64, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "color", label: "Crosshair color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 90, min: 40, max: 200, step: 10 },
    { key: "x", label: "X %", type: "slider", group: "Style", default: 50, min: 0, max: 100, step: 1 },
    { key: "y", label: "Y %", type: "slider", group: "Style", default: 50, min: 0, max: 100, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: CrosshairComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const rotation = Number(frame.rotation ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2, size.width * 0.8);

    const s = Number(settings.size) / 100;
    const px = (Number(settings.x) / 100) * size.width;
    const py = (Number(settings.y) / 100) * size.height;
    ctx.globalAlpha = opacity;
    ctx.translate(px, py);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale * s, scale * s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -45);
    ctx.lineTo(0, -25);
    ctx.moveTo(0, 25);
    ctx.lineTo(0, 45);
    ctx.moveTo(-45, 0);
    ctx.lineTo(-25, 0);
    ctx.moveTo(25, 0);
    ctx.lineTo(45, 0);
    ctx.stroke();
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
