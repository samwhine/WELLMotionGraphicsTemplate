import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function flashOpacity(seconds: number, peak: number, duration: number) {
  if (seconds < 0 || seconds > duration) return 0;
  const half = duration / 2;
  if (seconds < half) return (seconds / half) * peak;
  return peak * (1 - (seconds - half) / half);
}

function FlashTransitionComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const opacity = flashOpacity(currentTime - Number(settings.delay), Number(settings.peakOpacity), Number(settings.duration));
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div className="absolute inset-0" style={{ background: String(settings.flashColor), opacity }} />
    </div>
  );
}

export const flashTransitionTemplate: MotionTemplate = {
  id: "flash-transition",
  name: "Flash",
  category: "transitions",
  description: "A quick bright flash punches through the frame — a fast, energetic cut point between clips.",
  tags: ["flash", "transition", "cut", "fast", "punch"],
  style: ["Digital", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "flashColor", label: "Flash color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "peakOpacity", label: "Peak opacity", type: "slider", group: "Style", default: 0.95, min: 0.3, max: 1, step: 0.05 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.25, min: 0.1, max: 0.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.2 };
  },
  Component: FlashTransitionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const opacity = flashOpacity(t - Number(settings.delay), Number(settings.peakOpacity), Number(settings.duration));
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.flashColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.restore();
  },
};
