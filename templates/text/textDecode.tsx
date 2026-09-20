import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

const BINARY_CHARS = "01";
const HEX_CHARS = "0123456789ABCDEF";

function glyphAt(charIndex: number, frameIndex: number, charset: string) {
  const seed = Math.sin(charIndex * 91.7 + frameIndex * 12.9898) * 43758.5453;
  const n = (seed - Math.floor(seed)) * charset.length;
  return charset[Math.floor(n)] ?? charset[0]!;
}

function resolvedTextAt(text: string, seconds: number, stagger: number, decodeDuration: number, fps: number, charset: string) {
  return text
    .split("")
    .map((ch, i) => {
      if (ch === " ") return " ";
      const revealAt = i * stagger + decodeDuration;
      if (seconds >= revealAt) return ch;
      if (seconds < i * stagger) return glyphAt(i, 0, charset);
      const frameIndex = Math.floor(seconds * fps);
      return glyphAt(i, frameIndex, charset);
    })
    .join("");
}

function TextDecodeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const text = String(settings.text);
  const stagger = Number(settings.stagger);
  const decodeDuration = Number(settings.decodeDuration);
  const charset = String(settings.mode) === "hex" ? HEX_CHARS : BINARY_CHARS;
  const display = resolvedTextAt(text, currentTime, stagger, decodeDuration, 20, charset);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div style={{ fontFamily: "var(--font-mono)", fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.color), letterSpacing: "0.02em" }}>
        {display}
      </div>
    </div>
  );
}

export const textDecodeTemplate: MotionTemplate = {
  id: "text-decode",
  name: "Text Decode",
  category: "text",
  description: "Binary or hex noise resolves character by character into readable text — a data-decryption reveal.",
  tags: ["text", "decode", "binary", "hex", "digital"],
  style: ["Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "DECRYPTED" },
    {
      key: "mode",
      label: "Noise mode",
      type: "select",
      group: "Text",
      default: "binary",
      options: [
        { label: "Binary", value: "binary" },
        { label: "Hex", value: "hex" },
      ],
    },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 44, min: 20, max: 100, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#5B8CFF" },
    { key: "stagger", label: "Stagger", type: "slider", group: "Animation", default: 0.03, min: 0.01, max: 0.1, step: 0.01 },
    { key: "decodeDuration", label: "Decode length", type: "slider", group: "Animation", default: 0.4, min: 0.15, max: 1, step: 0.05 },
  ],
  render: (settings) => {
    const text = String(settings.text);
    const stagger = Number(settings.stagger);
    const decodeDuration = Number(settings.decodeDuration);
    return { clips: [], totalDuration: text.length * stagger + decodeDuration + 0.5 };
  },
  Component: TextDecodeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const text = String(settings.text);
    const stagger = Number(settings.stagger);
    const decodeDuration = Number(settings.decodeDuration);
    const charset = String(settings.mode) === "hex" ? HEX_CHARS : BINARY_CHARS;
    const display = resolvedTextAt(text, t, stagger, decodeDuration, 20, charset);
    ctx.save();
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${Number(settings.fontSize)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(display, size.width / 2, size.height / 2);
    ctx.restore();
  },
};
