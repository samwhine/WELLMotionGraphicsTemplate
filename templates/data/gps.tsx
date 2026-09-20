import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const PIN_TRACKS: Track[] = [
  { property: "y", keyframes: [{ time: 0, value: -30 }, { time: 0.6, value: 0, easing: "cubicIn" }, { time: 0.75, value: -6, easing: "cubicOut" }, { time: 1, value: 0, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.15, value: 1, easing: "linear" }] },
];

function buildPinClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("gps-pin", duration, PIN_TRACKS, delay);
}

function pulseFrame(seconds: number, delay: number, pinDuration: number, speed: number) {
  const local = seconds - delay - pinDuration;
  if (local < 0) return { scale: 0, opacity: 0 };
  const cycle = (local * speed) % 1;
  return { scale: 0.3 + cycle * 1.4, opacity: 1 - cycle };
}

function GpsComponent({
  settings,
  bind,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const size = Number(settings.size);
  const delay = Number(settings.delay);
  const pinDuration = Number(settings.duration);
  const pulse = pulseFrame(currentTime, delay, pinDuration, Number(settings.pulseSpeed));

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div className="relative" style={{ width: size, height: size }}>
        <div
          className="absolute rounded-full"
          style={{
            left: "50%",
            bottom: "18%",
            width: size * 0.5,
            height: size * 0.5 * 0.4,
            background: String(settings.color),
            transform: `translateX(-50%) scale(${pulse.scale})`,
            opacity: pulse.opacity * 0.4,
          }}
        />
        <svg ref={bind("gps-pin")} width={size} height={size} viewBox="0 0 24 24" fill={String(settings.color)} style={{ position: "absolute", inset: 0 }}>
          <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
        </svg>
      </div>
    </div>
  );
}

export const gpsTemplate: MotionTemplate = {
  id: "gps-pin",
  name: "GPS",
  category: "data",
  description: "A location pin drops in and settles, then emits a pulsing ground ripple — for maps and check-ins.",
  tags: ["gps", "location", "pin", "data", "map", "loop"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 50, max: 260, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Drop duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
    { key: "pulseSpeed", label: "Pulse speed", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [buildPinClip(settings)], totalDuration: delay + duration + 1.2 };
  },
  Component: GpsComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildPinClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const s = Number(settings.size);
    const pulse = pulseFrame(t, Number(settings.delay), Number(settings.duration), Number(settings.pulseSpeed));
    const cx = size.width / 2;
    const groundY = size.height / 2 + s * 0.32;

    ctx.save();
    ctx.globalAlpha = pulse.opacity * 0.4;
    ctx.fillStyle = String(settings.color);
    ctx.beginPath();
    ctx.ellipse(cx, groundY, (s * 0.25) * pulse.scale, (s * 0.1) * pulse.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = opacity;
    const scale = s / 24;
    ctx.translate(cx - 12 * scale, size.height / 2 - 12 * scale + y);
    ctx.scale(scale, scale);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"));
    ctx.restore();
  },
};
