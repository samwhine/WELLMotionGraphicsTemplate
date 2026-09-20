import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function DigitalTextComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const blockSize = Number(settings.blockSize);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: Number(settings.fontSize),
          fontWeight: 700,
          color: String(settings.color),
          opacity: progress,
          filter: `blur(${(1 - progress) * blockSize}px)`,
          letterSpacing: `${(1 - progress) * 8}px`,
        }}
      >
        {String(settings.text)}
      </div>
    </div>
  );
}

export const digitalTextTemplate: MotionTemplate = {
  id: "digital-text",
  name: "Digital Text",
  category: "text",
  description: "Monospace text assembles from a blurred, spread-out pixel state into crisp focus — a digital construct look.",
  tags: ["digital", "text", "pixel", "assemble", "monospace"],
  style: ["Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "LOADING COMPLETE" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 40, min: 18, max: 100, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#5B8CFF" },
    { key: "blockSize", label: "Blur amount", type: "slider", group: "Animation", default: 10, min: 2, max: 24, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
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
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: DigitalTextComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const blockSize = Number(settings.blockSize);
    ctx.save();
    ctx.globalAlpha = progress;
    ctx.filter = `blur(${(1 - progress) * blockSize}px)`;
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2);
    ctx.restore();
  },
};
