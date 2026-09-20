import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function countdownFrame(seconds: number, from: number, secondsPerStep: number) {
  const stepIndex = Math.floor(seconds / secondsPerStep);
  const value = Math.max(0, from - stepIndex);
  const localT = (seconds % secondsPerStep) / secondsPerStep;
  const scale = 1 + (1 - localT) * 0.15; // slight pop at the start of each tick, settling down
  return { value, scale: Math.min(1.15, scale) };
}

function CountdownComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const from = Number(settings.from);
  const secondsPerStep = Number(settings.secondsPerStep);
  const frame = countdownFrame(currentTime, from, secondsPerStep);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        style={{
          fontSize: Number(settings.fontSize),
          fontWeight: 800,
          color: String(settings.color),
          fontVariantNumeric: "tabular-nums",
          transform: `scale(${frame.scale})`,
        }}
      >
        {frame.value}
      </div>
    </div>
  );
}

export const countdownTemplate: MotionTemplate = {
  id: "countdown",
  name: "Countdown",
  category: "text",
  description: "A number ticks down with a small pop on every step — for launches, deadlines, and hype builds.",
  tags: ["countdown", "number", "timer", "data", "text"],
  style: ["Digital", "Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "from", label: "Start from", type: "number", group: "Text", default: 5 },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 96, min: 40, max: 220, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "secondsPerStep", label: "Seconds per step", type: "slider", group: "Animation", default: 1, min: 0.3, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const from = Number(settings.from);
    const secondsPerStep = Number(settings.secondsPerStep);
    return { clips: [], totalDuration: (from + 1) * secondsPerStep };
  },
  Component: CountdownComponent,
  drawFrame: (ctx, settings, t, size) => {
    const from = Number(settings.from);
    const secondsPerStep = Number(settings.secondsPerStep);
    const frame = countdownFrame(t, from, secondsPerStep);
    ctx.save();
    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(frame.scale, frame.scale);
    ctx.fillText(String(frame.value), 0, 0);
    ctx.restore();
  },
};
