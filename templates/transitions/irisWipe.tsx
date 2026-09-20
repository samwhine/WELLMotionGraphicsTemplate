import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function IrisWipeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const mode = String(settings.mode);
  const radiusPct = mode === "open" ? progress * 75 : (1 - progress) * 75;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: "#000000" }}>
      <div className="absolute inset-0" style={{ background: String(settings.color), clipPath: `circle(${radiusPct}% at 50% 50%)` }} />
    </div>
  );
}

export const irisWipeTemplate: MotionTemplate = {
  id: "iris-wipe",
  name: "Iris Wipe",
  category: "transitions",
  description: "A circular aperture opens or closes around the center, like an old film camera iris — a classic cut.",
  tags: ["iris", "wipe", "transition", "camera", "vintage"],
  style: ["Cinematic", "Retro"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Reveal color", type: "color", group: "Style", default: "#5B8CFF" },
    {
      key: "mode",
      label: "Direction",
      type: "select",
      group: "Style",
      default: "open",
      options: [
        { label: "Iris open", value: "open" },
        { label: "Iris close", value: "close" },
      ],
    },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.2, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    {
      key: "easing",
      label: "Easing",
      type: "select",
      group: "Advanced",
      default: "cubicInOut",
      advanced: true,
      options: [
        { label: "Cubic In Out", value: "cubicInOut" },
        { label: "Linear", value: "linear" },
      ],
    },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: IrisWipeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const mode = String(settings.mode);
    ctx.save();
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, size.width, size.height);
    const maxR = Math.hypot(size.width, size.height) / 2;
    const r = mode === "open" ? progress * maxR : (1 - progress) * maxR;
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.arc(size.width / 2, size.height / 2, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
