import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function stepProgress(index: number, seconds: number, stagger: number, duration: number) {
  const local = seconds - index * stagger;
  if (local <= 0) return 0;
  return getEasing("cubicOut")(Math.min(1, local / duration));
}

function StepIndicatorComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const steps = Number(settings.stepCount);
  const stagger = Number(settings.stagger);
  const duration = Number(settings.duration);
  const size = Number(settings.dotSize);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className="flex items-center" style={{ gap: size * 0.6 }}>
        {Array.from({ length: steps }, (_, i) => {
          const p = stepProgress(i, currentTime, stagger, duration);
          return (
            <div key={i} className="flex items-center" style={{ gap: size * 0.6 }}>
              <div
                className="flex items-center justify-center rounded-full"
                style={{
                  width: size,
                  height: size,
                  background: p > 0.5 ? String(settings.activeColor) : String(settings.inactiveColor),
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: size * 0.45,
                  transform: `scale(${0.7 + p * 0.3})`,
                }}
              >
                {i + 1}
              </div>
              {i < steps - 1 && <div style={{ width: size * 1.4, height: 2, background: p > 0.9 ? String(settings.activeColor) : String(settings.inactiveColor) }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const stepIndicatorTemplate: MotionTemplate = {
  id: "step-indicator",
  name: "Step Indicator",
  category: "callouts",
  description: "Numbered step dots fill in one after another, connected by lines — for onboarding and process flows.",
  tags: ["step", "indicator", "callout", "onboarding", "process"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "stepCount", label: "Step count", type: "slider", group: "Style", default: 4, min: 2, max: 6, step: 1 },
    { key: "dotSize", label: "Dot size", type: "slider", group: "Style", default: 40, min: 24, max: 80, step: 2 },
    { key: "activeColor", label: "Active color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "inactiveColor", label: "Inactive color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 0.8, step: 0.05 },
    { key: "duration", label: "Duration per step", type: "slider", group: "Animation", default: 0.4, min: 0.2, max: 0.8, step: 0.05 },
  ],
  render: (settings) => {
    const steps = Number(settings.stepCount);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    return { clips: [], totalDuration: steps * stagger + duration + 0.3 };
  },
  Component: StepIndicatorComponent,
  drawFrame: (ctx, settings, t, size) => {
    const steps = Number(settings.stepCount);
    const stagger = Number(settings.stagger);
    const duration = Number(settings.duration);
    const dotSize = Number(settings.dotSize);
    const lineW = dotSize * 1.4;
    const totalW = steps * dotSize + (steps - 1) * lineW;
    const startX = size.width / 2 - totalW / 2 + dotSize / 2;
    const cy = size.height / 2;

    ctx.save();
    for (let i = 0; i < steps; i++) {
      const p = stepProgress(i, t, stagger, duration);
      const cx = startX + i * (dotSize + lineW);
      if (i < steps - 1) {
        ctx.strokeStyle = p > 0.9 ? String(settings.activeColor) : String(settings.inactiveColor);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + dotSize / 2, cy);
        ctx.lineTo(cx + dotSize / 2 + lineW, cy);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.7 + p * 0.3, 0.7 + p * 0.3);
      ctx.fillStyle = p > 0.5 ? String(settings.activeColor) : String(settings.inactiveColor);
      ctx.beginPath();
      ctx.arc(0, 0, dotSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 ${dotSize * 0.45}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), 0, 0);
      ctx.restore();
    }
    ctx.restore();
  },
};
