import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function pulseFrame(seconds: number, bpm: number) {
  const beatDuration = 60 / bpm;
  const local = seconds % beatDuration;
  const t = local / beatDuration;
  const attack = 0.1;
  if (t < attack) return getEasing("cubicOut")(t / attack);
  return 1 - getEasing("cubicIn")((t - attack) / (1 - attack));
}

function BassPulseComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const bpm = Number(settings.bpm);
  const pulse = pulseFrame(currentTime, bpm);
  const scale = 1 + pulse * Number(settings.intensity) * 0.01;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, transparent ${30 - pulse * 15}%, ${String(settings.vignetteColor)} 100%)`,
          transform: `scale(${scale})`,
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <div style={{ width: 24, height: 24, borderRadius: "50%", background: String(settings.color), transform: `scale(${1 + pulse * 0.8})` }} />
      </div>
    </div>
  );
}

export const bassPulseTemplate: MotionTemplate = {
  id: "bass-pulse",
  name: "Bass Pulse",
  category: "audio",
  description: "The whole frame thumps with a vignette pulse on every beat — a heavy, bass-driven visual accent.",
  tags: ["bass", "pulse", "audio", "bpm", "loop", "beat"],
  style: ["Digital", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "vignetteColor", label: "Vignette color", type: "color", group: "Style", default: "rgba(91,140,255,0.5)" },
    { key: "color", label: "Center dot color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "intensity", label: "Intensity", type: "slider", group: "Animation", default: 4, min: 1, max: 10, step: 1 },
    { key: "bpm", label: "BPM", type: "slider", group: "Animation", default: 128, min: 60, max: 180, step: 1 },
  ],
  render: (settings) => {
    const bpm = Number(settings.bpm) || 128;
    return { clips: [], totalDuration: 60 / bpm };
  },
  Component: BassPulseComponent,
  drawFrame: (ctx, settings, t, size) => {
    const bpm = Number(settings.bpm);
    const pulse = pulseFrame(t, bpm);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const maxR = Math.hypot(size.width, size.height) / 2;
    const innerR = maxR * (0.3 - pulse * 0.15);
    const gradient = ctx.createRadialGradient(cx, cy, innerR, cx, cy, maxR);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(1, String(settings.vignetteColor));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.arc(cx, cy, 12 * (1 + pulse * 0.8), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
