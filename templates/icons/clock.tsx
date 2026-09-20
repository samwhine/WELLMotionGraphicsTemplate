import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function ClockComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const minuteAngle = currentTime * speed * 360;
  const hourAngle = currentTime * speed * 30;
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx={12} cy={12} r={9.5} stroke={String(settings.color)} strokeWidth={1.6} />
        <line x1={12} y1={12} x2={12} y2={7} stroke={String(settings.color)} strokeWidth={1.8} strokeLinecap="round" style={{ transformOrigin: "12px 12px", transform: `rotate(${hourAngle}deg)` }} />
        <line x1={12} y1={12} x2={12} y2={5} stroke={String(settings.color)} strokeWidth={1.4} strokeLinecap="round" style={{ transformOrigin: "12px 12px", transform: `rotate(${minuteAngle}deg)` }} />
      </svg>
    </div>
  );
}

export const clockTemplate: MotionTemplate = {
  id: "clock-icon",
  name: "Clock",
  category: "icons",
  description: "A clock face with hands sweeping continuously — for time, schedules, and deadline cues.",
  tags: ["clock", "time", "icon", "loop", "schedule"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "speed", label: "Speed (rev/sec)", type: "slider", group: "Animation", default: 0.4, min: 0.1, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.4;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: ClockComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const minuteAngle = ((t * speed * 360) % 360) * (Math.PI / 180);
    const hourAngle = ((t * speed * 30) % 360) * (Math.PI / 180);
    const s = Number(settings.size) / 24;
    const cx = size.width / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineCap = "round";
    ctx.save();
    ctx.rotate(hourAngle);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -5);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.rotate(minuteAngle);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -7);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  },
};
