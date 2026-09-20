import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function TextSplitComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const distance = Number(settings.distance) * progress;
  const fontSize = Number(settings.fontSize);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div style={{ position: "relative", fontSize, fontWeight: 800, color: String(settings.color) }}>
        <div style={{ clipPath: "inset(0 50% 0 0)", transform: `translateX(${-distance}px)` }}>{String(settings.text)}</div>
        <div style={{ position: "absolute", inset: 0, clipPath: "inset(0 0 0 50%)", transform: `translateX(${distance}px)` }}>
          {String(settings.text)}
        </div>
      </div>
    </div>
  );
}

export const textSplitTemplate: MotionTemplate = {
  id: "text-split",
  name: "Text Split",
  category: "text",
  description: "Text splits down the middle and the two halves slide apart, revealing the frame behind — a sharp reveal.",
  tags: ["text", "split", "reveal", "kinetic typography"],
  style: ["Digital", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "REVEAL" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "distance", label: "Split distance", type: "slider", group: "Animation", default: 200, min: 40, max: 500, step: 10 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.2, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicOut",
      advanced: true,
      options: [
        { label: "Cubic Out", value: "cubicOut" },
        { label: "Expo Out", value: "expoOut" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: TextSplitComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const distance = Number(settings.distance) * progress;
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    const metrics = ctx.measureText(text);
    const left = size.width / 2 - metrics.width / 2;
    const top = size.height / 2;
    ctx.fillStyle = String(settings.color);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    ctx.save();
    ctx.beginPath();
    ctx.rect(left - distance - 4, top - fontSize, metrics.width / 2 + 4, fontSize * 2);
    ctx.clip();
    ctx.fillText(text, left - distance, top);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(left + metrics.width / 2 + distance, top - fontSize, metrics.width / 2 + 4, fontSize * 2);
    ctx.clip();
    ctx.fillText(text, left + distance, top);
    ctx.restore();
    ctx.restore();
  },
};
