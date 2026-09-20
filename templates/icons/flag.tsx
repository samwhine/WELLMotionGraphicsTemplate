import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const FLAG_TRACKS: Track[] = [
  { property: "scaleX", keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.1, value: 1, easing: "linear" }] },
];
const POLE_TRACKS: Track[] = [{ property: "scaleY", keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1, easing: "cubicOut" }] }];

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return { pole: makeClip("flag-pole", duration * 0.5, POLE_TRACKS, delay), flag: makeClip("flag-cloth", duration * 0.6, FLAG_TRACKS, delay + duration * 0.3) };
}

function FlagComponent({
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
        <g ref={bind("flag-pole")} style={{ transformOrigin: "4px 21px" }}>
          <line x1={4} y1={21} x2={4} y2={3} stroke={String(settings.poleColor)} strokeWidth={1.8} strokeLinecap="round" />
        </g>
        <g ref={bind("flag-cloth")} style={{ transformOrigin: "4px 5px" }}>
          <path d="M4 4h14l-3 3.5L18 11H4V4z" fill={String(settings.color)} />
        </g>
      </svg>
    </div>
  );
}

export const flagTemplate: MotionTemplate = {
  id: "flag-icon",
  name: "Flag",
  category: "icons",
  description: "A pole rises, then a flag unfurls from it — for milestones, reports, and marking achievements.",
  tags: ["flag", "icon", "milestone", "marker", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Flag color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "poleColor", label: "Pole color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.7, min: 0.3, max: 1.4, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { pole, flag } = buildClips(settings);
    return { clips: [pole, flag], totalDuration: (flag.delay ?? 0) + flag.duration + 0.3 };
  },
  Component: FlagComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { pole, flag } = buildClips(settings);
    const pf = sampleClip(pole, t);
    const ff = sampleClip(flag, t);
    const s = Number(settings.size) / 24;
    const cx = size.width / 2 - 12 * s;
    const cy = size.height / 2 - 12 * s;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.poleColor);
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.save();
    ctx.translate(4, 21);
    ctx.scale(1, Number(pf.scaleY ?? 1));
    ctx.translate(-4, -21);
    ctx.beginPath();
    ctx.moveTo(4, 21);
    ctx.lineTo(4, 3);
    ctx.stroke();
    ctx.restore();

    ctx.globalAlpha = Number(ff.opacity ?? 1);
    ctx.save();
    ctx.translate(4, 5);
    ctx.scale(Number(ff.scaleX ?? 1), 1);
    ctx.translate(-4, -5);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D("M4 4h14l-3 3.5L18 11H4V4z"));
    ctx.restore();
    ctx.restore();
  },
};
