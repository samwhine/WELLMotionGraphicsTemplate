import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function barHeight(index: number) {
  return 0.2 + seededRandom(index * 2.3) * 0.8;
}

function PodcastWaveformComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const barCount = Number(settings.barCount);
  const loopDuration = Number(settings.loopDuration);
  const progress = (currentTime % loopDuration) / loopDuration;
  const playheadIndex = progress * barCount;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div className="flex h-[35%] w-full items-center gap-[2px]">
        {Array.from({ length: barCount }, (_, i) => {
          const h = barHeight(i);
          const played = i < playheadIndex;
          return (
            <div
              key={i}
              style={{
                width: `${100 / (barCount * 1.3)}%`,
                height: `${h * 100}%`,
                background: played ? String(settings.playedColor) : String(settings.unplayedColor),
                borderRadius: 999,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export const podcastWaveformTemplate: MotionTemplate = {
  id: "podcast-waveform",
  name: "Podcast Waveform",
  category: "audio",
  description: "A fixed waveform shape with a moving playhead that colors bars as they play — a podcast progress display.",
  tags: ["podcast", "waveform", "audio", "playhead", "loop"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "barCount", label: "Bar count", type: "slider", group: "Style", default: 50, min: 20, max: 100, step: 5 },
    { key: "playedColor", label: "Played color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "unplayedColor", label: "Unplayed color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "loopDuration", label: "Loop duration", type: "slider", group: "Animation", default: 3, min: 1, max: 8, step: 0.5 },
  ],
  render: (settings) => {
    const loopDuration = Number(settings.loopDuration) || 3;
    return { clips: [], totalDuration: loopDuration };
  },
  Component: PodcastWaveformComponent,
  drawFrame: (ctx, settings, t, size) => {
    const barCount = Number(settings.barCount);
    const loopDuration = Number(settings.loopDuration);
    const progress = (t % loopDuration) / loopDuration;
    const playheadIndex = progress * barCount;
    const gap = 2;
    const areaWidth = size.width * 0.8;
    const barWidth = areaWidth / (barCount * 1.3);
    const totalWidth = barCount * barWidth + (barCount - 1) * gap;
    const startX = (size.width - totalWidth) / 2;
    const cy = size.height / 2;
    const maxH = size.height * 0.35;

    ctx.save();
    for (let i = 0; i < barCount; i++) {
      const h = barHeight(i) * maxH;
      const x = startX + i * (barWidth + gap);
      const y = cy - h / 2;
      ctx.fillStyle = i < playheadIndex ? String(settings.playedColor) : String(settings.unplayedColor);
      const r = Math.min(barWidth / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + barWidth, y, x + barWidth, y + h, r);
      ctx.arcTo(x + barWidth, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + barWidth, y, r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },
};
