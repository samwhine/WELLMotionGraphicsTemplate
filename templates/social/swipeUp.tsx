import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function bounceY(seconds: number, speed: number, amplitude: number) {
  return -Math.abs(Math.sin(seconds * speed * Math.PI)) * amplitude;
}

function SwipeUpComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const amplitude = Number(settings.amplitude);
  const y = bounceY(currentTime, speed, amplitude);
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full flex-col items-center justify-end gap-1 overflow-hidden pb-[12%]">
      <div style={{ transform: `translateY(${y}px)`, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
        <svg width={fontSize * 1.4} height={fontSize * 1.4} viewBox="0 0 24 24" fill="none">
          <path d="M6 15l6-6 6 6" stroke={String(settings.color)} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span style={{ fontSize: fontSize * 0.6, color: String(settings.color), fontWeight: 600 }}>{String(settings.label)}</span>
      </div>
    </div>
  );
}

export const swipeUpTemplate: MotionTemplate = {
  id: "swipe-up",
  name: "Swipe Up",
  category: "social",
  description: "A bouncing chevron with a label prompts a swipe-up gesture — for stories, links, and CTAs.",
  tags: ["swipe", "gesture", "social", "cta", "loop"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "label", label: "Label", type: "text", group: "Text", default: "Swipe up" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 28, min: 16, max: 56, step: 1 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "amplitude", label: "Bounce height", type: "slider", group: "Animation", default: 12, min: 4, max: 30, step: 1 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 1, min: 0.5, max: 2.5, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 1;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: SwipeUpComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const amplitude = Number(settings.amplitude);
    const y = bounceY(t, speed, amplitude);
    const fontSize = Number(settings.fontSize);
    const cx = size.width / 2;
    const baseY = size.height * 0.85;

    ctx.save();
    ctx.translate(cx, baseY + y);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const s = fontSize * 1.4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.25, s * 0.1);
    ctx.lineTo(0, -s * 0.15);
    ctx.lineTo(s * 0.25, s * 0.1);
    ctx.stroke();
    ctx.fillStyle = String(settings.color);
    ctx.font = `600 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.label), 0, fontSize * 0.5);
    ctx.restore();
  },
};
