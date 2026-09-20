import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function beatScale(seconds: number, bpm: number) {
  const beatDuration = 60 / bpm;
  const local = seconds % beatDuration;
  const t = local / beatDuration;
  const attack = 0.15;
  if (t < attack) return 1 + getEasing("cubicOut")(t / attack) * 0.25;
  return 1 + (1 - getEasing("cubicIn")((t - attack) / (1 - attack))) * 0.25;
}

function BeatPulseComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const bpm = Number(settings.bpm);
  const scale = beatScale(currentTime, bpm);
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: String(settings.color),
          transform: `scale(${scale})`,
        }}
      />
    </div>
  );
}

export const beatPulseTemplate: MotionTemplate = {
  id: "beat-pulse",
  name: "Beat Pulse",
  category: "audio",
  description: "A circle pulses to a steady BPM beat, looping — a simple rhythm indicator for music-synced content.",
  tags: ["beat", "pulse", "audio", "bpm", "loop", "rhythm"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 160, min: 60, max: 360, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FF5B7A" },
    { key: "bpm", label: "BPM", type: "slider", group: "Animation", default: 120, min: 60, max: 180, step: 1 },
  ],
  render: (settings) => {
    const bpm = Number(settings.bpm) || 120;
    return { clips: [], totalDuration: 60 / bpm };
  },
  Component: BeatPulseComponent,
  drawFrame: (ctx, settings, t, size) => {
    const bpm = Number(settings.bpm);
    const scale = beatScale(t, bpm);
    const s = Number(settings.size);
    ctx.save();
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.arc(size.width / 2, size.height / 2, (s / 2) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
