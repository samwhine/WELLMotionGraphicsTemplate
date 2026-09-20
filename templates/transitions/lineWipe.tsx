import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function LineWipeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const lineCount = Number(settings.lineCount);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.fromColor) }}>
      <div style={{ position: "absolute", inset: 0, display: "flex" }}>
        {Array.from({ length: lineCount }, (_, i) => {
          const stagger = i * 0.015;
          const localP = Math.max(0, Math.min(1, (progress - stagger) / (1 - stagger)));
          return (
            <div key={i} style={{ flex: 1, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", inset: 0, background: String(settings.toColor), transform: `translateY(${(1 - localP) * 100}%)` }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const lineWipeTemplate: MotionTemplate = {
  id: "line-wipe",
  name: "Line Wipe",
  category: "transitions",
  description: "Thin vertical strips wipe in from the bottom with a slight stagger — a crisp venetian-blind reveal.",
  tags: ["line", "wipe", "transition", "strips", "minimal"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fromColor", label: "From color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "toColor", label: "To color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "lineCount", label: "Line count", type: "slider", group: "Style", default: 20, min: 6, max: 40, step: 2 },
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
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: LineWipeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const lineCount = Number(settings.lineCount);
    const colW = size.width / lineCount;
    ctx.save();
    ctx.fillStyle = String(settings.fromColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.toColor);
    for (let i = 0; i < lineCount; i++) {
      const stagger = i * 0.015;
      const localP = Math.max(0, Math.min(1, (progress - stagger) / (1 - stagger)));
      const h = size.height * localP;
      ctx.fillRect(i * colW, size.height - h, colW + 1, h);
    }
    ctx.restore();
  },
};
