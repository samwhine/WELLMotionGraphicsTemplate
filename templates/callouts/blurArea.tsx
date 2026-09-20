import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function BlurAreaComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const maxBlur = Number(settings.maxBlur);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.textColor) }}>{String(settings.text)}</div>
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${Number(settings.x)}%`,
          top: `${Number(settings.y)}%`,
          width: `${Number(settings.width)}%`,
          height: `${Number(settings.height)}%`,
          transform: "translate(-50%, -50%)",
          backdropFilter: `blur(${maxBlur * progress}px)`,
          background: `rgba(0,0,0,${0.15 * progress})`,
          borderRadius: 10,
        }}
      />
    </div>
  );
}

export const blurAreaTemplate: MotionTemplate = {
  id: "blur-area",
  name: "Blur Area",
  category: "callouts",
  description: "A rectangular region of the frame blurs in gradually — for obscuring a face, sign, or spoiler.",
  tags: ["blur", "area", "callout", "censor", "privacy"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Background text", type: "text", group: "Text", default: "Sensitive content behind here" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 32, min: 16, max: 64, step: 2 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "x", label: "Center X %", type: "slider", group: "Style", default: 50, min: 0, max: 100, step: 1 },
    { key: "y", label: "Center Y %", type: "slider", group: "Style", default: 50, min: 0, max: 100, step: 1 },
    { key: "width", label: "Width %", type: "slider", group: "Style", default: 40, min: 10, max: 100, step: 1 },
    { key: "height", label: "Height %", type: "slider", group: "Style", default: 25, min: 10, max: 100, step: 1 },
    { key: "maxBlur", label: "Max blur", type: "slider", group: "Style", default: 16, min: 4, max: 40, step: 1 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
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
  Component: BlurAreaComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.fillStyle = String(settings.textColor);
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2, size.width * 0.8);

    const x = (Number(settings.x) / 100) * size.width;
    const y = (Number(settings.y) / 100) * size.height;
    const w = (Number(settings.width) / 100) * size.width;
    const h = (Number(settings.height) / 100) * size.height;
    ctx.filter = `blur(${Number(settings.maxBlur) * progress}px)`;
    ctx.fillStyle = `rgba(20,20,24,${0.6 * progress})`;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.restore();
  },
};
