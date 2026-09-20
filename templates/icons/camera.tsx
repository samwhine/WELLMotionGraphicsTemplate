import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function shutterProgress(seconds: number, speed: number) {
  const cycle = (seconds * speed) % 1;
  return cycle < 0.5 ? cycle / 0.5 : 1 - (cycle - 0.5) / 0.5; // 0 -> 1 -> 0
}

function CameraComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const close = shutterProgress(currentTime, speed);
  const size = Number(settings.size);
  const bladeCount = 6;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24">
        <circle cx={12} cy={12} r={9} fill="none" stroke={String(settings.color)} strokeWidth={1.4} opacity={0.4} />
        {Array.from({ length: bladeCount }, (_, i) => {
          const angle = (i / bladeCount) * 360;
          const r = 7 * (1 - close * 0.75);
          return (
            <polygon
              key={i}
              points={`12,12 ${12 + r},${12 - 1.5} ${12 + r},${12 + 1.5}`}
              fill={String(settings.color)}
              opacity={0.85}
              transform={`rotate(${angle} 12 12)`}
            />
          );
        })}
      </svg>
    </div>
  );
}

export const cameraTemplate: MotionTemplate = {
  id: "camera-shutter",
  name: "Camera",
  category: "icons",
  description: "A camera shutter's blades close and reopen in a steady loop — a photo/capture indicator.",
  tags: ["camera", "shutter", "icon", "photo", "loop"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.8;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: CameraComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const close = shutterProgress(t, speed);
    const s = Number(settings.size) / 24;
    const bladeCount = 6;
    ctx.save();
    ctx.translate(size.width / 2 - 12 * s, size.height / 2 - 12 * s);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(12, 12, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = String(settings.color);
    for (let i = 0; i < bladeCount; i++) {
      const angle = ((i / bladeCount) * 360 * Math.PI) / 180;
      const r = 7 * (1 - close * 0.75);
      ctx.save();
      ctx.translate(12, 12);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, -1.5);
      ctx.lineTo(r, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },
};
