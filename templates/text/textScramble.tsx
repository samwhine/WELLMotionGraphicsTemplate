import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

// Deterministic per-character, per-frame pseudo-random pick — no
// Math.random, so live preview and canvas export always agree.
function glyphAt(charIndex: number, frameIndex: number) {
  const seed = Math.sin(charIndex * 91.7 + frameIndex * 12.9898) * 43758.5453;
  const n = (seed - Math.floor(seed)) * GLYPHS.length;
  return GLYPHS[Math.floor(n)] ?? GLYPHS[0]!;
}

function resolvedTextAt(text: string, seconds: number, stagger: number, scrambleDuration: number, fps: number) {
  return text
    .split("")
    .map((ch, i) => {
      if (ch === " ") return " ";
      const revealAt = i * stagger + scrambleDuration;
      if (seconds >= revealAt) return ch;
      if (seconds < i * stagger) return ch; // not started yet — show real char dimly (handled via opacity by caller)
      const frameIndex = Math.floor(seconds * fps);
      return glyphAt(i, frameIndex);
    })
    .join("");
}

function TextScrambleComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const text = String(settings.text);
  const stagger = Number(settings.stagger);
  const scrambleDuration = Number(settings.scrambleDuration);
  const display = resolvedTextAt(text, currentTime, stagger, scrambleDuration, 24);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: Number(settings.fontSize),
          fontWeight: 700,
          color: String(settings.color),
          letterSpacing: "0.02em",
        }}
      >
        {display}
      </div>
    </div>
  );
}

export const textScrambleTemplate: MotionTemplate = {
  id: "text-scramble",
  name: "Text Scramble",
  category: "text",
  description: "Characters cycle through random glyphs before locking into the real word, left to right — a decode effect.",
  tags: ["text", "scramble", "decode", "digital", "glitch"],
  style: ["Digital", "Glitch"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "ACCESS GRANTED" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 48, min: 20, max: 120, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#5BE07A" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.04, min: 0.01, max: 0.12, step: 0.01 },
    {
      key: "scrambleDuration",
      label: "Scramble length",
      type: "slider",
      group: "Animation",
      default: 0.35,
      min: 0.1,
      max: 0.8,
      step: 0.05,
    },
  ],
  render: (settings) => {
    const text = String(settings.text);
    const stagger = Number(settings.stagger);
    const scrambleDuration = Number(settings.scrambleDuration);
    return { clips: [], totalDuration: text.length * stagger + scrambleDuration + 0.5 };
  },
  Component: TextScrambleComponent,
  drawFrame: (ctx, settings, t, size) => {
    const text = String(settings.text);
    const stagger = Number(settings.stagger);
    const scrambleDuration = Number(settings.scrambleDuration);
    const display = resolvedTextAt(text, t, stagger, scrambleDuration, 24);
    ctx.save();
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(display, size.width / 2, size.height / 2);
    ctx.restore();
  },
};
