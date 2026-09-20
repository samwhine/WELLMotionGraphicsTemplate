import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function lerpColor(a: string, b: string, t: number) {
  const pa = parseInt(a.replace("#", ""), 16);
  const pb = parseInt(b.replace("#", ""), 16);
  const ar = (pa >> 16) & 255,
    ag = (pa >> 8) & 255,
    ab = pa & 255;
  const br = (pb >> 16) & 255,
    bg = (pb >> 8) & 255,
    bb = pb & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function FollowButtonComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const bg = lerpColor(String(settings.followColor), String(settings.followingColor), progress);
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        style={{
          background: bg,
          color: String(settings.textColor),
          fontSize,
          fontWeight: 600,
          padding: `${fontSize * 0.5}px ${fontSize * 1.4}px`,
          borderRadius: 999,
          display: "flex",
          alignItems: "center",
          gap: fontSize * 0.35,
        }}
      >
        {progress > 0.5 && (
          <svg width={fontSize * 0.9} height={fontSize * 0.9} viewBox="0 0 24 24" fill="none" style={{ opacity: (progress - 0.5) * 2 }}>
            <path d="M5 13l4 4L19 7" stroke={String(settings.textColor)} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {progress < 0.5 ? String(settings.followLabel) : String(settings.followingLabel)}
      </div>
    </div>
  );
}

export const followButtonTemplate: MotionTemplate = {
  id: "follow-button",
  name: "Follow",
  category: "social",
  description: "A follow button morphs its color and label into a confirmed 'Following' state with a checkmark.",
  tags: ["follow", "button", "social", "cta"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "followLabel", label: "Before label", type: "text", group: "Text", default: "Follow" },
    { key: "followingLabel", label: "After label", type: "text", group: "Text", default: "Following" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 22, min: 14, max: 40, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "followColor", label: "Before color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "followingColor", label: "After color", type: "color", group: "Style", default: "#3A3B40" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.3, min: 0, max: 1.5, step: 0.05 },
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
    return { clips: [], totalDuration: delay + duration + 0.5 };
  },
  Component: FollowButtonComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const bg = lerpColor(String(settings.followColor), String(settings.followingColor), progress);
    const fontSize = Number(settings.fontSize);
    const label = progress < 0.5 ? String(settings.followLabel) : String(settings.followingLabel);
    ctx.save();
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(label).width;
    const padX = fontSize * 1.4;
    const padY = fontSize * 0.5;
    const w = textW + padX * 2;
    const h = fontSize + padY * 2;
    const x = size.width / 2 - w / 2;
    const y = size.height / 2 - h / 2;
    const r = h / 2;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, size.width / 2, size.height / 2);
    ctx.restore();
  },
};
