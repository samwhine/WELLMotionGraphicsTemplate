import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

// A simple abstract interlocking mark: a circle with a diagonal cut — reads
// as a generic geometric logomark, distinct from any real brand.
const MARK_D = "M50 10 A40 40 0 1 1 49.9 10 M20 50 L80 50 M50 20 L50 80";

function LogoDrawComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        <path
          d={MARK_D}
          pathLength={100}
          fill="none"
          stroke={String(settings.color)}
          strokeWidth={4}
          strokeLinecap="round"
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress * 100 }}
        />
      </svg>
      {progress > 0.85 && (
        <div style={{ fontSize: size * 0.16, fontWeight: 700, color: String(settings.color), opacity: (progress - 0.85) / 0.15 }}>
          {String(settings.text)}
        </div>
      )}
    </div>
  );
}

export const logoDrawTemplate: MotionTemplate = {
  id: "logo-draw",
  name: "Logo Draw",
  category: "logo",
  description: "An abstract geometric mark draws itself stroke by stroke, then the wordmark fades in below.",
  tags: ["logo", "brand", "draw", "mark", "geometric"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "size", label: "Mark size", type: "slider", group: "Style", default: 140, min: 60, max: 300, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1.4, min: 0.6, max: 2.5, step: 0.1 },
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
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: LogoDrawComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);

    const cx = size.width / 2;
    const cy = size.height / 2 - s * 0.15;
    const scale = s / 100;
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 4;
    ctx.lineCap = "round";

    // Approximate the circle + cross-lines path proportionally by segment.
    const circleLen = 2 * Math.PI * 40;
    const lineLen = 60 + 60;
    const total = circleLen + lineLen;
    const drawn = total * progress;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-50, -50);
    if (drawn <= circleLen) {
      const frac = drawn / circleLen;
      ctx.beginPath();
      ctx.arc(50, 50, 40, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(50, 50, 40, 0, Math.PI * 2);
      ctx.stroke();
      const lineDrawn = drawn - circleLen;
      ctx.beginPath();
      if (lineDrawn <= 60) {
        ctx.moveTo(20, 50);
        ctx.lineTo(20 + lineDrawn, 50);
      } else {
        ctx.moveTo(20, 50);
        ctx.lineTo(80, 50);
        const vLen = lineDrawn - 60;
        ctx.moveTo(50, 20);
        ctx.lineTo(50, 20 + vLen);
      }
      ctx.stroke();
    }
    ctx.restore();

    if (progress > 0.85) {
      ctx.globalAlpha = (progress - 0.85) / 0.15;
      ctx.fillStyle = String(settings.color);
      ctx.font = `700 ${s * 0.16}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(settings.text), cx, cy + s * 0.7);
    }
    ctx.restore();
  },
};
