import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function waveFrame(index: number, seconds: number, speed: number) {
  const cycle = ((seconds * speed + index * 0.25) % 1);
  return { opacity: index < 2 ? 1 : 1 - cycle };
}

function SpeakerComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const size = Number(settings.size);
  const muted = Boolean(settings.muted);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M4 9v6h4l5 5V4L8 9H4z" fill={String(settings.color)} />
        {!muted &&
          [0, 1].map((i) => {
            const r = 3 + i * 3.5;
            return (
              <path
                key={i}
                d={`M ${15 + r * 0.3} ${12 - r} A ${r} ${r} 0 0 1 ${15 + r * 0.3} ${12 + r}`}
                stroke={String(settings.color)}
                strokeWidth={1.6}
                strokeLinecap="round"
                fill="none"
                opacity={waveFrame(i, currentTime, speed).opacity}
              />
            );
          })}
        {muted && <path d="M16 9l5 6M21 9l-5 6" stroke={String(settings.color)} strokeWidth={1.8} strokeLinecap="round" />}
      </svg>
    </div>
  );
}

export const speakerTemplate: MotionTemplate = {
  id: "speaker-icon",
  name: "Speaker",
  category: "icons",
  description: "A speaker icon emits expanding sound waves in a loop — for audio, volume, and sound-on states.",
  tags: ["speaker", "volume", "audio", "icon", "loop"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "muted", label: "Muted", type: "toggle", group: "Style", default: false },
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "speed", label: "Wave speed", type: "slider", group: "Animation", default: 1, min: 0.3, max: 2.5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 1;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: SpeakerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const s = Number(settings.size) / 24;
    const muted = Boolean(settings.muted);
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M4 9v6h4l5 5V4L8 9H4z"));
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    if (!muted) {
      [0, 1].forEach((i) => {
        const r = 3 + i * 3.5;
        const { opacity } = waveFrame(i, t, speed);
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.arc(15, 12, r, -Math.PI / 3, Math.PI / 3);
        ctx.stroke();
      });
    } else {
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(16, 9);
      ctx.lineTo(21, 15);
      ctx.moveTo(21, 9);
      ctx.lineTo(16, 15);
      ctx.stroke();
    }
    ctx.restore();
  },
};
