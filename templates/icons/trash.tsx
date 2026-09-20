import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const LID_TRACKS: Track[] = [
  { property: "rotation", keyframes: [{ time: 0, value: 0 }, { time: 0.4, value: -25, easing: "cubicOut" }, { time: 0.7, value: -25 }, { time: 1, value: 0, easing: "cubicOut" }] },
];
const BODY_TRACKS: Track[] = [{ property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.1, value: 1, easing: "linear" }] }];

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return { lid: makeClip("trash-lid", duration, LID_TRACKS, delay), body: makeClip("trash-body", duration, BODY_TRACKS, delay) };
}

function TrashComponent({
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
        <g ref={bind("trash-body")}>
          <path d="M6 7h12l-1 13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 7z" fill={String(settings.color)} fillOpacity={0.15} stroke={String(settings.color)} strokeWidth={1.6} />
          <path d="M10 11v6M14 11v6" stroke={String(settings.color)} strokeWidth={1.6} strokeLinecap="round" />
        </g>
        <g ref={bind("trash-lid")} style={{ transformOrigin: "5px 7px" }}>
          <path d="M4 7h16M9 7V4h6v3" stroke={String(settings.color)} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </svg>
    </div>
  );
}

export const trashTemplate: MotionTemplate = {
  id: "trash-icon",
  name: "Trash",
  category: "icons",
  description: "A trash can lid pops open and closes — for delete, remove, and discard actions.",
  tags: ["trash", "delete", "icon", "remove", "ui"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.3, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { lid, body } = buildClips(settings);
    return { clips: [body, lid], totalDuration: (lid.delay ?? 0) + lid.duration + 0.3 };
  },
  Component: TrashComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { lid, body } = buildClips(settings);
    const lf = sampleClip(lid, t);
    const bf = sampleClip(body, t);
    const s = Number(settings.size) / 24;
    const cx = size.width / 2 - 12 * s;
    const cy = size.height / 2 - 12 * s;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = Number(bf.opacity ?? 1) * 0.15;
    ctx.fill(new Path2D("M6 7h12l-1 13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 7z"));
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    ctx.stroke(new Path2D("M6 7h12l-1 13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 7z"));
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(10, 11);
    ctx.lineTo(10, 17);
    ctx.moveTo(14, 11);
    ctx.lineTo(14, 17);
    ctx.stroke();

    ctx.save();
    ctx.translate(5, 7);
    ctx.rotate((Number(lf.rotation ?? 0) * Math.PI) / 180);
    ctx.translate(-5, -7);
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(4, 7);
    ctx.lineTo(20, 7);
    ctx.moveTo(9, 7);
    ctx.lineTo(9, 4);
    ctx.lineTo(15, 4);
    ctx.lineTo(15, 7);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  },
};
