import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(maxBlur: number): Track[] {
  return [
    { property: "blur", keyframes: [{ time: 0, value: maxBlur }, { time: 1, value: 0, easing: "cubicOut" }] },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.3, value: 1, easing: "linear" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("blur-reveal", duration, buildTracks(Number(settings.maxBlur)), delay);
}

function BlurRevealComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div ref={bind("blur-reveal")} style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const blurRevealTemplate: MotionTemplate = {
  id: "blur-reveal",
  name: "Blur Reveal",
  category: "text",
  description: "Text resolves from a heavy out-of-focus blur into crisp clarity — a calm, cinematic focus pull.",
  tags: ["text", "blur", "reveal", "focus", "cinematic"],
  style: ["Cinematic", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "IN FOCUS" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 60, min: 24, max: 150, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "maxBlur", label: "Max blur", type: "slider", group: "Animation", default: 24, min: 8, max: 50, step: 2 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.4, max: 2, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: BlurRevealComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const blur = Number(frame.blur ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);
    ctx.restore();
  },
};
