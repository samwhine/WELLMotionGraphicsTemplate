import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildTracks(height: number): Track[] {
  return [
    {
      property: "y",
      keyframes: [
        { time: 0, value: -height },
        { time: 0.45, value: 0, easing: "cubicIn" },
        { time: 0.6, value: -height * 0.3, easing: "cubicOut" },
        { time: 0.75, value: 0, easing: "cubicIn" },
        { time: 0.85, value: -height * 0.1, easing: "cubicOut" },
        { time: 1, value: 0, easing: "cubicIn" },
      ],
    },
    { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.08, value: 1, easing: "linear" }] },
  ];
}

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("logo-bounce", duration, buildTracks(Number(settings.height)), delay);
}

function LogoBounceComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div ref={bind("logo-bounce")} style={{ fontSize: Number(settings.fontSize), fontWeight: 800, letterSpacing: "-0.02em", color: String(settings.color) }}>
        {String(settings.text)}
      </div>
    </div>
  );
}

export const logoBounceTemplate: MotionTemplate = {
  id: "logo-bounce",
  name: "Logo Bounce",
  category: "logo",
  description: "A wordmark drops from above and bounces to a stop, like it landed on the baseline — playful and physical.",
  tags: ["logo", "brand", "bounce", "wordmark", "playful"],
  style: ["Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "height", label: "Drop height", type: "slider", group: "Animation", default: 140, min: 60, max: 320, step: 10 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.5, max: 2, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: LogoBounceComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2 + y);
    ctx.restore();
  },
};
