import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const RING_TRACK: Track = {
  property: "rotation",
  keyframes: [
    { time: 0, value: 0 },
    { time: 0.1, value: -14, easing: "linear" },
    { time: 0.25, value: 12, easing: "linear" },
    { time: 0.4, value: -8, easing: "linear" },
    { time: 0.55, value: 5, easing: "linear" },
    { time: 0.7, value: -2, easing: "linear" },
    { time: 1, value: 0, easing: "easeOut" },
  ],
};

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const bell = makeClip("bell-icon", duration, [RING_TRACK], delay);
  const badge = makeClip(
    "bell-badge",
    duration * 0.3,
    [
      {
        property: "scale",
        keyframes: [
          { time: 0, value: 0 },
          { time: 0.7, value: 1.3, easing: "cubicOut" },
          { time: 1, value: 1, easing: "cubicOut" },
        ],
      },
    ],
    delay + duration * 0.6
  );
  return { bell, badge };
}

function NotificationBellComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <svg
        ref={bind("bell-icon")}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        style={{ transformOrigin: "50% 15%" }}
      >
        <path
          d="M12 3a5 5 0 0 0-5 5v3c0 1-.4 1.9-1.1 2.6L5 15h14l-.9-1.4A3.7 3.7 0 0 1 17 11V8a5 5 0 0 0-5-5z"
          stroke={String(settings.color)}
          strokeWidth={1.6}
          strokeLinejoin="round"
          fill={String(settings.color)}
          fillOpacity={0.15}
        />
        <path d="M9.5 17a2.5 2.5 0 0 0 5 0" stroke={String(settings.color)} strokeWidth={1.6} strokeLinecap="round" />
      </svg>
      <div
        ref={bind("bell-badge")}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          marginTop: -size * 0.42,
          marginLeft: size * 0.08,
          width: size * 0.28,
          height: size * 0.28,
          borderRadius: "50%",
          background: String(settings.badgeColor),
          border: "2px solid #0B0C0F",
        }}
      />
    </div>
  );
}

export const notificationBellTemplate: MotionTemplate = {
  id: "notification-bell",
  name: "Notification",
  category: "social",
  description: "A bell icon rings and settles, then a badge pops in — for new-notification moments.",
  tags: ["notification", "bell", "social", "alert", "icon"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 48, max: 280, step: 4 },
    { key: "color", label: "Bell color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "badgeColor", label: "Badge color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 1, min: 0.5, max: 2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { bell, badge } = buildClips(settings);
    const totalDuration = Math.max((bell.delay ?? 0) + bell.duration, (badge.delay ?? 0) + badge.duration) + 0.4;
    return { clips: [bell, badge], totalDuration };
  },
  Component: NotificationBellComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { bell, badge } = buildClips(settings);
    const bf = sampleClip(bell, t);
    const bd = sampleClip(badge, t);
    const s = Number(settings.size);
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.translate(cx, cy - s * 0.1);
    ctx.rotate(((Number(bf.rotation ?? 0)) * Math.PI) / 180);
    ctx.translate(-cx, -(cy - s * 0.1));
    ctx.strokeStyle = String(settings.color);
    ctx.fillStyle = String(settings.color);
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.32, Math.PI, 0);
    ctx.lineTo(cx + s * 0.32, cy + s * 0.18);
    ctx.lineTo(cx - s * 0.32, cy + s * 0.18);
    ctx.closePath();
    ctx.globalAlpha = 0.15;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.restore();

    const badgeScale = Number(bd.scale ?? 0);
    if (badgeScale > 0.01) {
      ctx.save();
      ctx.fillStyle = String(settings.badgeColor);
      ctx.beginPath();
      ctx.arc(cx + s * 0.34, cy - s * 0.28, s * 0.11 * badgeScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },
};
