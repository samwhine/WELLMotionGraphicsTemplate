import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

const GEAR_PATH =
  "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9.4 3.1-1.9-.3a7.5 7.5 0 0 0-.6-1.5l1.2-1.5a1 1 0 0 0-.1-1.3l-1.4-1.4a1 1 0 0 0-1.3-.1l-1.5 1.2a7.5 7.5 0 0 0-1.5-.6l-.3-1.9a1 1 0 0 0-1-.8h-2a1 1 0 0 0-1 .8l-.3 1.9a7.5 7.5 0 0 0-1.5.6L6.7 4.9a1 1 0 0 0-1.3.1L4 6.4a1 1 0 0 0-.1 1.3l1.2 1.5a7.5 7.5 0 0 0-.6 1.5l-1.9.3a1 1 0 0 0-.8 1v2a1 1 0 0 0 .8 1l1.9.3a7.5 7.5 0 0 0 .6 1.5L4 17.3a1 1 0 0 0 .1 1.3l1.4 1.4a1 1 0 0 0 1.3.1l1.5-1.2a7.5 7.5 0 0 0 1.5.6l.3 1.9a1 1 0 0 0 1 .8h2a1 1 0 0 0 1-.8l.3-1.9a7.5 7.5 0 0 0 1.5-.6l1.5 1.2a1 1 0 0 0 1.3-.1l1.4-1.4a1 1 0 0 0 .1-1.3l-1.2-1.5a7.5 7.5 0 0 0 .6-1.5l1.9-.3a1 1 0 0 0 .8-1v-2a1 1 0 0 0-.8-1z";

function SettingsComponent({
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
      <svg width={size} height={size} viewBox="0 0 24 24" fill={String(settings.color)} style={{ transform: `rotate(${rotation}deg)` }}>
        <path d={GEAR_PATH} />
      </svg>
    </div>
  );
}

export const settingsTemplate: MotionTemplate = {
  id: "settings-icon",
  name: "Settings",
  category: "icons",
  description: "A gear icon rotates continuously — for settings, configuration, and processing states.",
  tags: ["settings", "gear", "icon", "loop", "config"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "speed", label: "Speed (rev/sec)", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 1, step: 0.05 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.3;
    return { clips: [], totalDuration: 1 / speed };
  },
  Component: SettingsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const rotation = ((t * speed * 360) % 360) * (Math.PI / 180);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate(rotation);
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D(GEAR_PATH));
    ctx.restore();
  },
};
