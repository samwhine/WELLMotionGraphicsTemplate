import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function dotOffset(index: number, seconds: number, speed: number) {
  const phase = seconds * speed - index * 0.6;
  return -Math.max(0, Math.sin(phase * Math.PI)) * 1; // 0..1, clipped to positive lobe
}

function LoadingDotsComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center gap-3 overflow-hidden">
      {[0, 1, 2].map((i) => {
        const lift = dotOffset(i, currentTime, speed) * size * 0.6;
        return (
          <div
            key={i}
            style={{
              width: size,
              height: size,
              borderRadius: "50%",
              background: String(settings.color),
              transform: `translateY(${lift}px)`,
            }}
          />
        );
      })}
    </div>
  );
}

export const loadingDotsTemplate: MotionTemplate = {
  id: "loading-dots",
  name: "Loading Dots",
  category: "data",
  description: "Three dots bounce in a steady, looping sequence — the classic 'please wait' indicator.",
  tags: ["loading", "dots", "spinner", "data", "ui", "loop"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Dot size", type: "slider", group: "Style", default: 18, min: 8, max: 40, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 1.5, min: 0.5, max: 3, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 1.5;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: LoadingDotsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const dotSize = Number(settings.size);
    const gap = 12;
    const totalW = dotSize * 3 + gap * 2;
    const startX = size.width / 2 - totalW / 2 + dotSize / 2;
    const cy = size.height / 2;
    ctx.save();
    ctx.fillStyle = String(settings.color);
    for (let i = 0; i < 3; i++) {
      const lift = dotOffset(i, t, speed) * dotSize * 0.6;
      ctx.beginPath();
      ctx.arc(startX + i * (dotSize + gap), cy + lift, dotSize / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
