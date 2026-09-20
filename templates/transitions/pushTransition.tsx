import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function PushTransitionComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const shared: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: Number(settings.fontSize),
    fontWeight: 700,
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div style={{ ...shared, background: String(settings.fromColor), color: String(settings.fromTextColor), transform: `translateX(${-progress * 100}%)` }}>
        {String(settings.fromText)}
      </div>
      <div style={{ ...shared, background: String(settings.toColor), color: String(settings.toTextColor), transform: `translateX(${(1 - progress) * 100}%)` }}>
        {String(settings.toText)}
      </div>
    </div>
  );
}

export const pushTransitionTemplate: MotionTemplate = {
  id: "push-transition",
  name: "Push",
  category: "transitions",
  description: "The new slide pushes the old one off screen in one clean motion — a classic slide-deck advance.",
  tags: ["push", "transition", "slide", "minimal"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "fromText", label: "From text", type: "text", group: "Text", default: "Slide 1" },
    { key: "toText", label: "To text", type: "text", group: "Text", default: "Slide 2" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 48, min: 20, max: 120, step: 2 },
    { key: "fromColor", label: "From background", type: "color", group: "Style", default: "#16171B" },
    { key: "fromTextColor", label: "From text color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "toColor", label: "To background", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "toTextColor", label: "To text color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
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
  Component: PushTransitionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const fromX = -progress * size.width;
    ctx.fillStyle = String(settings.fromColor);
    ctx.fillRect(fromX, 0, size.width, size.height);
    ctx.fillStyle = String(settings.fromTextColor);
    ctx.fillText(String(settings.fromText), fromX + size.width / 2, size.height / 2);

    const toX = (1 - progress) * size.width;
    ctx.fillStyle = String(settings.toColor);
    ctx.fillRect(toX, 0, size.width, size.height);
    ctx.fillStyle = String(settings.toTextColor);
    ctx.fillText(String(settings.toText), toX + size.width / 2, size.height / 2);
    ctx.restore();
  },
};
