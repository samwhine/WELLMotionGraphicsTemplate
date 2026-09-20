import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing, EasingName } from "@/lib/motion/easing";

function progressAt(seconds: number, delay: number, duration: number, easingName: EasingName) {
  const local = seconds - delay;
  if (local <= 0) return 0;
  const t = duration <= 0 ? 1 : Math.min(1, local / duration);
  return getEasing(easingName)(t);
}

function CurvedArrowComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const progress = progressAt(currentTime, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
  const flip = String(settings.flip) === "true";
  const d = "M10 90 Q 40 10, 90 30";
  const headD = flip ? "M78 20 L92 30 L82 42" : "M78 20 L92 30 L82 42";

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={140} height={140} viewBox="0 0 100 100" style={{ transform: flip ? "scaleX(-1)" : undefined }}>
        <path
          d={d}
          pathLength={100}
          fill="none"
          stroke={String(settings.color)}
          strokeWidth={Number(settings.thickness)}
          strokeLinecap="round"
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - Math.min(1, progress / 0.75) * 100 }}
        />
        <path
          d={headD}
          pathLength={100}
          fill="none"
          stroke={String(settings.color)}
          strokeWidth={Number(settings.thickness)}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ strokeDasharray: 100, strokeDashoffset: 100 - Math.max(0, Math.min(1, (progress - 0.75) / 0.25)) * 100 }}
        />
      </svg>
    </div>
  );
}

export const curvedArrowTemplate: MotionTemplate = {
  id: "curved-arrow",
  name: "Curved Arrow",
  category: "callouts",
  description: "A hand-drawn curved arrow sweeps in and points — friendlier and more organic than a straight arrow.",
  tags: ["arrow", "curved", "callout", "hand-drawn", "annotation"],
  style: ["Hand-drawn", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "thickness", label: "Thickness", type: "slider", group: "Style", default: 5, min: 2, max: 10, step: 1 },
    {
      key: "flip",
      label: "Flip horizontal",
      type: "select",
      group: "Style",
      default: "false",
      options: [
        { label: "No", value: "false" },
        { label: "Yes", value: "true" },
      ],
    },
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
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: CurvedArrowComponent,
  drawFrame: (ctx, settings, t, size) => {
    const progress = progressAt(t, Number(settings.delay), Number(settings.duration), String(settings.easing) as EasingName);
    const flip = String(settings.flip) === "true";

    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    if (flip) ctx.scale(-1, 1);
    ctx.translate(-70, -70);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = Number(settings.thickness);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const shaftProgress = Math.min(1, progress / 0.75);
    if (shaftProgress > 0) {
      ctx.beginPath();
      // Approximate the quadratic curve M10,90 Q40,10 90,30 with sampled points.
      const steps = 24;
      const drawnSteps = Math.round(steps * shaftProgress);
      for (let i = 0; i <= drawnSteps; i++) {
        const u = i / steps;
        const x = (1 - u) * (1 - u) * 10 + 2 * (1 - u) * u * 40 + u * u * 90;
        const y = (1 - u) * (1 - u) * 90 + 2 * (1 - u) * u * 10 + u * u * 30;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    const headProgress = Math.max(0, Math.min(1, (progress - 0.75) / 0.25));
    if (headProgress > 0) {
      ctx.beginPath();
      ctx.moveTo(78, 20);
      ctx.lineTo(78 + (92 - 78) * Math.min(1, headProgress * 2), 20 + (30 - 20) * Math.min(1, headProgress * 2));
      if (headProgress > 0.5) {
        const f2 = (headProgress - 0.5) * 2;
        ctx.lineTo(92 + (82 - 92) * f2, 30 + (42 - 30) * f2);
      }
      ctx.stroke();
    }
    ctx.restore();
  },
};
