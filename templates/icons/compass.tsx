import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const NEEDLE_TRACKS: Track[] = [
  { property: "rotation", keyframes: [{ time: 0, value: 720 }, { time: 1, value: 0, easing: "cubicOut" }] },
];
const RING_TRACKS: Track[] = [{ property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] }];

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return { needle: makeClip("compass-needle", duration, NEEDLE_TRACKS, delay), ring: makeClip("compass-ring", duration, RING_TRACKS, delay) };
}

function CompassComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const size = Number(settings.size);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <g ref={bind("compass-ring")}>
          <circle cx={12} cy={12} r={9.5} stroke={String(settings.color)} strokeWidth={1.6} />
        </g>
        <g ref={bind("compass-needle")} style={{ transformOrigin: "12px 12px" }}>
          <path d="M12 6l3 6-3 6-3-6 3-6z" fill={String(settings.needleColor)} />
        </g>
      </svg>
    </div>
  );
}

export const compassTemplate: MotionTemplate = {
  id: "compass-icon",
  name: "Compass",
  category: "icons",
  description: "A compass needle spins several times before settling pointing up — for navigation and direction cues.",
  tags: ["compass", "navigation", "icon", "direction", "map"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Ring color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "needleColor", label: "Needle color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.9, min: 0.4, max: 1.8, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { needle, ring } = buildClips(settings);
    return { clips: [ring, needle], totalDuration: (needle.delay ?? 0) + needle.duration + 0.3 };
  },
  Component: CompassComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { needle, ring } = buildClips(settings);
    const nf = sampleClip(needle, t);
    const rf = sampleClip(ring, t);
    const s = Number(settings.size) / 24;
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.save();
    ctx.globalAlpha = Number(rf.opacity ?? 1);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 9.5 * s, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.translate(cx, cy);
    ctx.rotate((Number(nf.rotation ?? 0) * Math.PI) / 180);
    ctx.scale(s, s);
    ctx.fillStyle = String(settings.needleColor);
    ctx.fill(new Path2D("M0 -6l3 6-3 6-3-6 3-6z"));
    ctx.restore();
  },
};
