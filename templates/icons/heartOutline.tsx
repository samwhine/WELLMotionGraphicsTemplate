import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function beatScale(seconds: number, bpm: number) {
  const beatDuration = 60 / bpm;
  const local = seconds % beatDuration;
  const t = local / beatDuration;
  return 1 + Math.max(0, Math.sin(t * Math.PI * 2)) * 0.12;
}

function HeartOutlineComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const bpm = Number(settings.bpm);
  const scale = beatScale(currentTime, bpm);
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ transform: `scale(${scale})` }}>
        <path
          d="M12 21s-6.7-4.35-9.3-8.1C1 10.2 1.4 6.9 4 5.2c2.2-1.4 4.9-.7 6.4 1.1.4.5.9 1.1 1.6 1.9.7-.8 1.2-1.4 1.6-1.9 1.5-1.8 4.2-2.5 6.4-1.1 2.6 1.7 3 5 1.3 7.7C18.7 16.65 12 21 12 21z"
          stroke={String(settings.color)}
          strokeWidth={1.8}
          fill="none"
        />
      </svg>
    </div>
  );
}

export const heartOutlineTemplate: MotionTemplate = {
  id: "heart-outline",
  name: "Heart Outline",
  category: "icons",
  description: "An outlined heart beats with a steady pulse, looping — for a quieter 'liked' or favorite state.",
  tags: ["heart", "outline", "icon", "beat", "loop", "favorite"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "bpm", label: "Beat rate (BPM)", type: "slider", group: "Animation", default: 70, min: 40, max: 140, step: 5 },
  ],
  render: (settings) => {
    const bpm = Number(settings.bpm) || 70;
    return { clips: [], totalDuration: 60 / bpm };
  },
  Component: HeartOutlineComponent,
  drawFrame: (ctx, settings, t, size) => {
    const bpm = Number(settings.bpm);
    const scale = beatScale(t, bpm);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale * s, scale * s);
    ctx.translate(-12, -12);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.8;
    ctx.stroke(
      new Path2D(
        "M12 21s-6.7-4.35-9.3-8.1C1 10.2 1.4 6.9 4 5.2c2.2-1.4 4.9-.7 6.4 1.1.4.5.9 1.1 1.6 1.9.7-.8 1.2-1.4 1.6-1.9 1.5-1.8 4.2-2.5 6.4-1.1 2.6 1.7 3 5 1.3 7.7C18.7 16.65 12 21 12 21z"
      )
    );
    ctx.restore();
  },
};
