import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function wordAt(words: string[], seconds: number, cycleSpeed: number, lockAt: number) {
  if (seconds >= lockAt) return words[words.length - 1] ?? "";
  const index = Math.floor(seconds * cycleSpeed) % words.length;
  return words[index] ?? "";
}

function RandomWordsComponent({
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
  const cycleSpeed = Number(settings.cycleSpeed);
  const lockAt = Number(settings.lockAt);
  const word = wordAt(words, currentTime, cycleSpeed, lockAt);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>{word}</div>
    </div>
  );
}

export const randomWordsTemplate: MotionTemplate = {
  id: "random-words",
  name: "Random Words",
  category: "text",
  description: "Words rapidly cycle through a list before locking onto the final word — a slot-machine reveal.",
  tags: ["text", "random", "words", "cycle", "reveal"],
  style: ["Playful", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "words", label: "Words (comma-separated, last = final)", type: "text", group: "Text", default: "fast, faster, instant" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 64, min: 24, max: 160, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "cycleSpeed", label: "Cycle speed", type: "slider", group: "Animation", default: 8, min: 3, max: 20, step: 1 },
    { key: "lockAt", label: "Lock at (sec)", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const lockAt = Number(settings.lockAt);
    return { clips: [], totalDuration: lockAt + 0.6 };
  },
  Component: RandomWordsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const words = String(settings.words)
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    const cycleSpeed = Number(settings.cycleSpeed);
    const lockAt = Number(settings.lockAt);
    const word = wordAt(words, t, cycleSpeed, lockAt);
    ctx.save();
    ctx.fillStyle = String(settings.color);
    ctx.font = `800 ${Number(settings.fontSize)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(word, size.width / 2, size.height / 2);
    ctx.restore();
  },
};
