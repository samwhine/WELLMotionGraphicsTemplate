import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(distance: number, blurAmount: number): Track[] {
  return [
    { property: "x", keyframes: [{ time: 0, value: -distance }, { time: 1, value: 0, easing: "expoOut" }] },
    {
      property: "blur",
      keyframes: [
        { time: 0, value: blurAmount },
        { time: 0.35, value: blurAmount },
        { time: 1, value: 0, easing: "cubicOut" },
      ],
    },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.15, value: 1, easing: "linear" }, { time: 1, value: 1 }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("whip-pan", duration, buildTracks(Number(settings.distance), Number(settings.blur)), delay);
}

function WhipPanComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        ref={bind("whip-pan")}
        style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.color) }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const whipPanTemplate: MotionTemplate = {
  id: "whip-pan",
  name: "Whip Pan",
  category: "transitions",
  description: "Content whips in fast with a motion-blur streak that snaps sharp on landing — a fast-paced edit transition.",
  tags: ["whip", "pan", "transition", "blur", "fast"],
  style: ["Cinematic", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "NEXT UP" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "distance", label: "Distance", type: "slider", group: "Animation", default: 400, min: 100, max: 900, step: 20 },
    { key: "blur", label: "Blur amount", type: "slider", group: "Animation", default: 24, min: 4, max: 48, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.35, min: 0.15, max: 0.8, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: WhipPanComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const x = Number(frame.x ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.filter = `blur(${Number(frame.blur ?? 0)}px)`;
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2 + x, size.height / 2);
    ctx.restore();
  },
};
