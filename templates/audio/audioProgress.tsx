import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function AudioProgressComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const total = Number(settings.totalSeconds);
  const loopDuration = Number(settings.loopDuration);
  const progress = (currentTime % loopDuration) / loopDuration;
  const elapsed = progress * total;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden px-14">
      <div style={{ height: 4, width: "100%", background: String(settings.trackColor), borderRadius: 2, overflow: "hidden" }}>
        <div style={{ width: `${progress * 100}%`, height: "100%", background: String(settings.fillColor) }} />
      </div>
      <div className="flex w-full justify-between" style={{ fontSize: Number(settings.fontSize), color: String(settings.labelColor), fontVariantNumeric: "tabular-nums" }}>
        <span>{formatTime(elapsed)}</span>
        <span>{formatTime(total)}</span>
      </div>
    </div>
  );
}

export const audioProgressTemplate: MotionTemplate = {
  id: "audio-progress",
  name: "Audio Progress",
  category: "audio",
  description: "A slim scrubber bar fills with a live elapsed/total time label, looping — for podcast and track UIs.",
  tags: ["audio", "progress", "scrubber", "loop", "player"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "totalSeconds", label: "Total duration (sec)", type: "number", group: "Text", default: 184 },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 18, min: 12, max: 32, step: 1 },
    { key: "labelColor", label: "Label color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "trackColor", label: "Track color", type: "color", group: "Style", default: "#2A2B30" },
    { key: "fillColor", label: "Fill color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "loopDuration", label: "Loop duration (sec)", type: "slider", group: "Animation", default: 3, min: 1, max: 8, step: 0.5 },
  ],
  render: (settings) => {
    const loopDuration = Number(settings.loopDuration) || 3;
    return { clips: [], totalDuration: loopDuration };
  },
  Component: AudioProgressComponent,
  drawFrame: (ctx, settings, t, size) => {
    const total = Number(settings.totalSeconds);
    const loopDuration = Number(settings.loopDuration);
    const progress = (t % loopDuration) / loopDuration;
    const elapsed = progress * total;
    const fontSize = Number(settings.fontSize);
    const w = size.width * 0.72;
    const x = (size.width - w) / 2;
    const y = size.height / 2 - 2;

    ctx.save();
    ctx.fillStyle = String(settings.trackColor);
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = String(settings.fillColor);
    ctx.fillRect(x, y, w * progress, 4);

    ctx.font = `400 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.labelColor);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(formatTime(elapsed), x, y + fontSize * 1.4);
    ctx.textAlign = "right";
    ctx.fillText(formatTime(total), x + w, y + fontSize * 1.4);
    ctx.restore();
  },
};
