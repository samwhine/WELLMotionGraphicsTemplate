import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function reactionFrame(index: number, seconds: number, duration: number) {
  const seed = index * 4.4;
  const xBase = 40 + seededRandom(seed) * 20;
  const speedFactor = 0.7 + seededRandom(seed + 1) * 0.6;
  const progress = ((seconds / duration) * speedFactor + seededRandom(seed + 2)) % 1;
  const x = xBase + Math.sin(progress * Math.PI * 3 + seed) * 10;
  const y = 90 - progress * 90;
  const opacity = Math.sin(progress * Math.PI);
  const scale = 0.7 + Math.sin(progress * Math.PI) * 0.4;
  return { x, y, opacity, scale };
}

function EmojiReactionComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const count = Number(settings.count);
  const duration = Number(settings.duration);
  const emoji = String(settings.emoji);
  const fontSize = Number(settings.fontSize);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        const f = reactionFrame(i, currentTime, duration);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${f.x}%`,
              top: `${f.y}%`,
              fontSize,
              opacity: f.opacity,
              transform: `translate(-50%, -50%) scale(${f.scale})`,
            }}
          >
            {emoji}
          </div>
        );
      })}
    </div>
  );
}

export const emojiReactionTemplate: MotionTemplate = {
  id: "emoji-reaction",
  name: "Emoji Reaction",
  category: "social",
  description: "Emoji reactions float upward and fade continuously, looping — like a live-stream reaction burst.",
  tags: ["emoji", "reaction", "social", "live", "loop"],
  style: ["Playful"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "emoji", label: "Emoji", type: "text", group: "Text", default: "❤️" },
    { key: "fontSize", label: "Size", type: "slider", group: "Style", default: 36, min: 16, max: 72, step: 2 },
    { key: "count", label: "Count", type: "slider", group: "Style", default: 6, min: 2, max: 15, step: 1 },
    { key: "duration", label: "Loop duration", type: "slider", group: "Animation", default: 2.5, min: 1, max: 5, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration) || 2.5;
    return { clips: [], totalDuration: duration };
  },
  Component: EmojiReactionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const count = Number(settings.count);
    const duration = Number(settings.duration);
    const emoji = String(settings.emoji);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < count; i++) {
      const f = reactionFrame(i, t, duration);
      ctx.globalAlpha = f.opacity;
      ctx.font = `${fontSize * f.scale}px sans-serif`;
      ctx.fillText(emoji, (f.x / 100) * size.width, (f.y / 100) * size.height);
    }
    ctx.restore();
  },
};
