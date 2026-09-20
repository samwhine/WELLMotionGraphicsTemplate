import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function ringScale(seconds: number, offset: number, speed: number) {
  const cycle = ((seconds * speed + offset) % 1);
  return { scale: 1 + cycle * 0.6, opacity: 1 - cycle };
}

function MicComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const size = Number(settings.size);
  const rings = [0, 0.33, 0.66].map((o) => ringScale(currentTime, o, speed));

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {rings.map((r, i) => (
          <circle key={i} cx={12} cy={10} r={4} stroke={String(settings.color)} strokeWidth={1} fill="none" opacity={r.opacity * 0.5} transform={`scale(${r.scale})`} style={{ transformOrigin: "12px 10px" }} />
        ))}
        <rect x={9} y={3} width={6} height={11} rx={3} fill={String(settings.color)} />
        <path d="M6 11a6 6 0 0 0 12 0M12 17v3M9 20h6" stroke={String(settings.color)} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export const micTemplate: MotionTemplate = {
  id: "mic-icon",
  name: "Mic",
  category: "icons",
  description: "A microphone icon with pulsing sound rings — for recording, voice, and audio-input states.",
  tags: ["mic", "microphone", "icon", "audio", "loop", "recording"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "speed", label: "Pulse speed", type: "slider", group: "Animation", default: 1, min: 0.3, max: 3, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 1;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: MicComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const s = Number(settings.size) / 24;
    const rings = [0, 0.33, 0.66].map((o) => ringScale(t, o, speed));
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    rings.forEach((r) => {
      ctx.globalAlpha = r.opacity * 0.5;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(12, 10, 4 * r.scale, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = String(settings.color);
    roundRect(ctx, 9, 3, 6, 11, 3);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(12, 11, 6, 0, Math.PI, false);
    ctx.moveTo(12, 17);
    ctx.lineTo(12, 20);
    ctx.moveTo(9, 20);
    ctx.lineTo(15, 20);
    ctx.stroke();
    ctx.restore();
  },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
