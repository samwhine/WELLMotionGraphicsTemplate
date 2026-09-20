import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(fromTracking: number, toTracking: number): Track[] {
  return [
    { property: "tracking", keyframes: [{ time: 0, value: fromTracking }, { time: 1, value: toTracking, easing: "cubicOut" }] },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1, easing: "easeOut" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("tracking-animation", duration, buildTracks(Number(settings.fromTracking), Number(settings.toTracking)), delay);
}

function TrackingAnimationComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div ref={bind("tracking-animation")} style={{ fontSize: Number(settings.fontSize), fontWeight: 600, color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const trackingAnimationTemplate: MotionTemplate = {
  id: "tracking-animation",
  name: "Tracking Animation",
  category: "text",
  description: "Letter spacing widens from tight to open as the text fades in — an elegant, editorial reveal.",
  tags: ["text", "tracking", "letter spacing", "minimal", "editorial"],
  style: ["Minimal", "Editorial", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "ESTABLISHED 2024" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 36, min: 16, max: 90, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "fromTracking", label: "Start spacing (em)", type: "slider", group: "Animation", default: -0.05, min: -0.1, max: 0, step: 0.01 },
    { key: "toTracking", label: "End spacing (em)", type: "slider", group: "Animation", default: 0.15, min: 0, max: 0.4, step: 0.01 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.4, max: 2, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: TrackingAnimationComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const tracking = Number(frame.tracking ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const text = String(settings.text);
    const letterSpacing = tracking * fontSize;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.color);
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textBaseline = "middle";

    let totalWidth = 0;
    const widths = text.split("").map((ch) => {
      const w = ctx.measureText(ch).width + letterSpacing;
      totalWidth += w;
      return w;
    });
    let x = size.width / 2 - totalWidth / 2;
    ctx.textAlign = "left";
    text.split("").forEach((ch, i) => {
      ctx.fillText(ch, x, size.height / 2);
      x += widths[i]!;
    });
    ctx.restore();
  },
};
