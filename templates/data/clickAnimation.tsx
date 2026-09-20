import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function ClickAnimationComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const moveDuration = Number(settings.moveDuration);
  const delay = Number(settings.delay);
  const moveProgress = progressAt(currentTime, delay, moveDuration, "cubicInOut" as EasingName);
  const startX = Number(settings.startX);
  const startY = Number(settings.startY);
  const endX = Number(settings.endX);
  const endY = Number(settings.endY);
  const x = startX + (endX - startX) * moveProgress;
  const y = startY + (endY - startY) * moveProgress;

  const clickLocal = currentTime - delay - moveDuration;
  const clicked = clickLocal >= 0 && clickLocal < 0.4;
  const clickScale = clicked ? 1 - Math.sin((clickLocal / 0.4) * Math.PI) * 0.25 : 1;
  const rippleP = clicked ? clickLocal / 0.4 : 0;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: 40, height: 40, border: `2px solid ${String(settings.color)}`, transform: `translate(-50%, -50%) scale(${0.3 + rippleP * 1.2})`, opacity: 1 - rippleP }} />
      <svg
        width={28}
        height={28}
        viewBox="0 0 24 24"
        fill={String(settings.color)}
        style={{ position: "absolute", left: `${x}%`, top: `${y}%`, transform: `translate(-15%, -10%) scale(${clickScale})` }}
      >
        <path d="M5 3l14 6-6 2-2 6-6-14z" />
      </svg>
    </div>
  );
}

export const clickAnimationTemplate: MotionTemplate = {
  id: "click-animation",
  name: "Click Animation",
  category: "data",
  description: "A cursor glides to a point and clicks with a ripple — for UI walkthroughs and tutorial overlays.",
  tags: ["cursor", "click", "ui", "data", "walkthrough"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "startX", label: "Start X %", type: "slider", group: "Animation", default: 20, min: 0, max: 100, step: 1 },
    { key: "startY", label: "Start Y %", type: "slider", group: "Animation", default: 30, min: 0, max: 100, step: 1 },
    { key: "endX", label: "End X %", type: "slider", group: "Animation", default: 65, min: 0, max: 100, step: 1 },
    { key: "endY", label: "End Y %", type: "slider", group: "Animation", default: 60, min: 0, max: 100, step: 1 },
    { key: "color", label: "Cursor color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "moveDuration", label: "Move duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.5, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0.2, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const moveDuration = Number(settings.moveDuration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + moveDuration + 0.6 };
  },
  Component: ClickAnimationComponent,
  drawFrame: (ctx, settings, t, size) => {
    const moveDuration = Number(settings.moveDuration);
    const delay = Number(settings.delay);
    const moveProgress = progressAt(t, delay, moveDuration, "cubicInOut" as EasingName);
    const startX = Number(settings.startX);
    const startY = Number(settings.startY);
    const endX = Number(settings.endX);
    const endY = Number(settings.endY);
    const px = ((startX + (endX - startX) * moveProgress) / 100) * size.width;
    const py = ((startY + (endY - startY) * moveProgress) / 100) * size.height;

    const clickLocal = t - delay - moveDuration;
    const clicked = clickLocal >= 0 && clickLocal < 0.4;
    const clickScale = clicked ? 1 - Math.sin((clickLocal / 0.4) * Math.PI) * 0.25 : 1;
    const rippleP = clicked ? clickLocal / 0.4 : 0;

    ctx.save();
    if (clicked) {
      ctx.globalAlpha = 1 - rippleP;
      ctx.strokeStyle = String(settings.color);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 20 * (0.3 + rippleP * 1.2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.translate(px, py);
    ctx.scale(clickScale, clickScale);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M5 3l14 6-6 2-2 6-6-14z"));
    ctx.restore();
  },
};
