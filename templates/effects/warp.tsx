import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function WarpComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const intensity = (1 - progress) * Number(settings.intensity);
  const text = String(settings.text);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div style={{ display: "flex", fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>
        {text.split("").map((ch, i) => {
          const y = Math.sin(i * 0.8 + currentTime * 6) * intensity;
          return (
            <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${y}px)` }}>
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export const warpTemplate: MotionTemplate = {
  id: "warp-effect",
  name: "Warp",
  category: "effects",
  description: "Text ripples through a wavy warp distortion that settles flat and stable — a liquid entrance effect.",
  tags: ["warp", "distortion", "effect", "wave", "text"],
  style: ["Digital", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "WARPED" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "intensity", label: "Intensity", type: "slider", group: "Animation", default: 30, min: 10, max: 60, step: 5 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1.2, min: 0.5, max: 2.5, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicOut",
      advanced: true,
      options: [
        { label: "Cubic Out", value: "cubicOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: WarpComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const intensity = (1 - progress) * Number(settings.intensity);
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    const widths = text.split("").map((ch) => ctx.measureText(ch).width);
    const totalWidth = widths.reduce((a, b) => a + b, 0);
    let x = size.width / 2 - totalWidth / 2;
    ctx.fillStyle = String(settings.color);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    text.split("").forEach((ch, i) => {
      const y = Math.sin(i * 0.8 + t * 6) * intensity;
      ctx.fillText(ch, x, size.height / 2 + y);
      x += widths[i]!;
    });
    ctx.restore();
  },
};
