import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function distortionAmount(seconds: number, delay: number, duration: number) {
  const local = seconds - delay;
  if (local < 0 || local > duration) return 0;
  const half = duration / 2;
  return local < half ? local / half : 1 - (local - half) / half;
}

function DistortionComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const amount = distortionAmount(currentTime, Number(settings.delay), Number(settings.duration));
  const sliceCount = 12;
  const text = String(settings.text);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div className="relative">
        {Array.from({ length: sliceCount }, (_, i) => {
          const seed = Math.sin(i * 12.9 + Math.floor(currentTime * 20)) * 43758.5453;
          const jitter = ((seed - Math.floor(seed)) * 2 - 1) * amount * Number(settings.maxOffset);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                inset: 0,
                overflow: "hidden",
                clipPath: `inset(${(i / sliceCount) * 100}% 0 ${100 - ((i + 1) / sliceCount) * 100}% 0)`,
                transform: `translateX(${jitter}px)`,
              }}
            >
              <div style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>{text}</div>
            </div>
          );
        })}
        <div style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color), opacity: 0 }}>{text}</div>
      </div>
    </div>
  );
}

export const distortionTemplate: MotionTemplate = {
  id: "distortion-effect",
  name: "Distortion",
  category: "effects",
  description: "Horizontal slices of the text jitter chaotically then snap back into alignment — a broken-signal burst.",
  tags: ["distortion", "glitch", "effect", "slices", "digital"],
  style: ["Glitch", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "SYSTEM ERROR" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "maxOffset", label: "Max offset", type: "slider", group: "Animation", default: 20, min: 5, max: 50, step: 5 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.4 };
  },
  Component: DistortionComponent,
  drawFrame: (ctx, settings, t, size) => {
    const amount = distortionAmount(t, Number(settings.delay), Number(settings.duration));
    const sliceCount = 12;
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = String(settings.color);

    const sliceH = size.height / sliceCount;
    for (let i = 0; i < sliceCount; i++) {
      const seed = Math.sin(i * 12.9 + Math.floor(t * 20)) * 43758.5453;
      const jitter = ((seed - Math.floor(seed)) * 2 - 1) * amount * Number(settings.maxOffset);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, i * sliceH, size.width, sliceH);
      ctx.clip();
      ctx.fillText(text, size.width / 2 + jitter, size.height / 2);
      ctx.restore();
    }
    ctx.restore();
  },
};
