import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function TextWaveComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const text = String(settings.text);
  const speed = Number(settings.speed);
  const amplitude = Number(settings.amplitude);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div style={{ display: "flex", fontSize: Number(settings.fontSize), fontWeight: 700, color: String(settings.color) }}>
        {text.split("").map((ch, i) => {
          const y = Math.sin(currentTime * speed - i * 0.5) * amplitude;
          return (
            <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${y}px)` }}>
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export const textWaveTemplate: MotionTemplate = {
  id: "text-wave",
  name: "Text Wave",
  category: "text",
  description: "Letters ripple up and down in a traveling wave, looping continuously — playful, rhythmic type motion.",
  tags: ["text", "wave", "loop", "kinetic typography", "playful"],
  style: ["Playful"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "WAVY TEXT" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "amplitude", label: "Amplitude", type: "slider", group: "Animation", default: 10, min: 2, max: 30, step: 1 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 4, min: 1, max: 10, step: 0.5 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 4;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: TextWaveComponent,
  drawFrame: (ctx, settings, t, size) => {
    const text = String(settings.text);
    const speed = Number(settings.speed);
    const amplitude = Number(settings.amplitude);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    const widths = text.split("").map((ch) => ctx.measureText(ch).width);
    const totalWidth = widths.reduce((a, b) => a + b, 0);
    let x = size.width / 2 - totalWidth / 2;
    ctx.fillStyle = String(settings.color);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    text.split("").forEach((ch, i) => {
      const y = Math.sin(t * speed - i * 0.5) * amplitude;
      ctx.fillText(ch, x, size.height / 2 + y);
      x += widths[i]!;
    });
    ctx.restore();
  },
};
