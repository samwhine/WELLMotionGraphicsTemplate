import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

function StoryRingComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const size = Number(settings.size);
  const gradId = "story-ring-grad";

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={String(settings.colorA)} />
              <stop offset="50%" stopColor={String(settings.colorB)} />
              <stop offset="100%" stopColor={String(settings.colorC)} />
            </linearGradient>
          </defs>
          <circle cx={50} cy={50} r={46} fill="none" stroke={`url(#${gradId})`} strokeWidth={5} pathLength={100} style={{ strokeDasharray: 100, strokeDashoffset: 100 - progress * 100 }} strokeLinecap="round" />
        </svg>
        <div
          className="absolute flex items-center justify-center rounded-full"
          style={{ inset: size * 0.1, background: String(settings.avatarColor), color: "#FFFFFF", fontWeight: 700, fontSize: size * 0.22 }}
        >
          {initials(String(settings.name))}
        </div>
      </div>
    </div>
  );
}

export const storyRingTemplate: MotionTemplate = {
  id: "story-ring",
  name: "Story Ring",
  category: "social",
  description: "A colorful gradient ring draws itself around an avatar — the classic 'new story' indicator.",
  tags: ["story", "ring", "social", "avatar", "gradient"],
  style: ["Playful", "Minimal"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "name", label: "Name", type: "text", group: "Text", default: "Jamie" },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 140, min: 60, max: 300, step: 10 },
    { key: "avatarColor", label: "Avatar color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "colorA", label: "Gradient start", type: "color", group: "Style", default: "#FFD65B" },
    { key: "colorB", label: "Gradient mid", type: "color", group: "Style", default: "#FF5B7A" },
    { key: "colorC", label: "Gradient end", type: "color", group: "Style", default: "#B85BFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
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
  Component: StoryRingComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const s = Number(settings.size);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const r = s * 0.46;

    ctx.save();
    const gradient = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    gradient.addColorStop(0, String(settings.colorA));
    gradient.addColorStop(0.5, String(settings.colorB));
    gradient.addColorStop(1, String(settings.colorC));
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 5 * (s / 100);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = String(settings.avatarColor);
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${s * 0.22}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials(String(settings.name)), cx, cy);
    ctx.restore();
  },
};
