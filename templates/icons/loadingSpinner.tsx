import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function LoadingSpinnerComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const rotation = currentTime * speed * 360;
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ transform: `rotate(${rotation}deg)` }}>
        <circle cx={12} cy={12} r={9} stroke={String(settings.trackColor)} strokeWidth={2.4} opacity={0.25} />
        <path d="M21 12a9 9 0 0 0-9-9" stroke={String(settings.color)} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export const loadingSpinnerTemplate: MotionTemplate = {
  id: "loading-spinner",
  name: "Loading Spinner",
  category: "icons",
  description: "A rotating arc spins continuously around a faint track — the classic loading indicator.",
  tags: ["loading", "spinner", "icon", "ui", "loop"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 100, min: 32, max: 240, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "trackColor", label: "Track color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "speed", label: "Speed (rev/sec)", type: "slider", group: "Animation", default: 1, min: 0.3, max: 3, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 1;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: LoadingSpinnerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const rotation = ((t * speed * 360) % 360) * (Math.PI / 180);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate(rotation);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.trackColor);
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = String(settings.color);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 9, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.restore();
  },
};
