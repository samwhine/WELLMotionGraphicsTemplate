import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { getEasing } from "@/lib/motion/easing";

function rotatingFrame(seconds: number, words: string[], interval: number, transition: number) {
  const n = words.length;
  const cycleTime = seconds % (interval * n);
  const index = Math.floor(cycleTime / interval);
  const localT = cycleTime % interval;
  const word = words[index] ?? words[0] ?? "";

  let opacity = 1;
  let y = 0;
  if (localT < transition) {
    const p = getEasing("cubicOut")(localT / transition);
    opacity = p;
    y = (1 - p) * 14;
  } else if (localT > interval - transition) {
    const p = getEasing("cubicIn")((localT - (interval - transition)) / transition);
    opacity = 1 - p;
    y = -p * 14;
  }
  return { word, opacity, y };
}

function RotatingWordsComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const words = String(settings.words)
    .split(",")
    .map((w) => w.trim())
    .filter(Boolean);
  const interval = Number(settings.interval);
  const transition = Number(settings.transition);
  const frame = rotatingFrame(currentTime, words, interval, transition);

  return (
    <div className="flex h-full w-full items-center justify-center gap-3 overflow-hidden px-10 text-center">
      <span style={{ fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.staticColor) }}>
        {String(settings.prefix)}
      </span>
      <span
        style={{
          fontSize: Number(settings.fontSize),
          fontWeight: 700,
          color: String(settings.highlightColor),
          opacity: frame.opacity,
          transform: `translateY(${frame.y}px)`,
          display: "inline-block",
        }}
      >
        {frame.word}
      </span>
    </div>
  );
}

export const rotatingWordsTemplate: MotionTemplate = {
  id: "rotating-words",
  name: "Rotating Words",
  category: "text",
  description: "One word swaps for the next on a steady interval, sliding out and in — great for feature lists.",
  tags: ["text", "rotating", "words", "loop", "kinetic typography"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "prefix", label: "Static prefix", type: "text", group: "Text", default: "Built for" },
    { key: "words", label: "Words (comma-separated)", type: "text", group: "Text", default: "editors, creators, teams" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 48, min: 20, max: 120, step: 2 },
    { key: "staticColor", label: "Prefix color", type: "color", group: "Text", default: "#9AA0AC" },
    { key: "highlightColor", label: "Word color", type: "color", group: "Text", default: "#5B8CFF" },
    { key: "interval", label: "Interval", type: "slider", group: "Animation", default: 1.2, min: 0.5, max: 3, step: 0.1 },
    { key: "transition", label: "Transition speed", type: "slider", group: "Animation", default: 0.25, min: 0.1, max: 0.6, step: 0.01 },
  ],
  render: (settings) => {
    const words = String(settings.words)
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    const interval = Number(settings.interval);
    return { clips: [], totalDuration: interval * Math.max(1, words.length) };
  },
  Component: RotatingWordsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const words = String(settings.words)
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    const interval = Number(settings.interval);
    const transition = Number(settings.transition);
    const frame = rotatingFrame(t, words, interval, transition);
    const fontSize = Number(settings.fontSize);
    const prefix = String(settings.prefix);

    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const prefixW = ctx.measureText(prefix).width;
    const gap = fontSize * 0.3;
    const wordW = ctx.measureText(frame.word).width;
    const totalW = prefixW + gap + wordW;
    const startX = size.width / 2 - totalW / 2;

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = String(settings.staticColor);
    ctx.fillText(prefix, startX, size.height / 2);

    ctx.globalAlpha = frame.opacity;
    ctx.fillStyle = String(settings.highlightColor);
    ctx.fillText(frame.word, startX + prefixW + gap, size.height / 2 + frame.y);
    ctx.restore();
  },
};
