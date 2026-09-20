import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const BODY_TRACKS: Track[] = [
  { property: "scale", keyframes: [{ time: 0, value: 0.7 }, { time: 1, value: 1, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
];
const PAPER_TRACKS: Track[] = [
  { property: "y", keyframes: [{ time: 0, value: 0 }, { time: 1, value: -6, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.4, value: 1, easing: "linear" }] },
];

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return {
    body: makeClip("print-body", duration * 0.6, BODY_TRACKS, delay),
    paper: makeClip("print-paper", duration * 0.6, PAPER_TRACKS, delay + duration * 0.3),
  };
}

function PrintComponent({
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
        <g ref={bind("print-paper")}>
          <rect x={7} y={2} width={10} height={6} fill={String(settings.color)} fillOpacity={0.15} stroke={String(settings.color)} strokeWidth={1.4} />
        </g>
        <g ref={bind("print-body")}>
          <rect x={4} y={8} width={16} height={9} rx={1.5} fill={String(settings.color)} fillOpacity={0.1} stroke={String(settings.color)} strokeWidth={1.6} />
          <rect x={7} y={14} width={10} height={7} fill={String(settings.color)} fillOpacity={0.15} stroke={String(settings.color)} strokeWidth={1.4} />
          <circle cx={17} cy={11} r={0.8} fill={String(settings.color)} />
        </g>
      </svg>
    </div>
  );
}

export const printTemplate: MotionTemplate = {
  id: "print-icon",
  name: "Print",
  category: "icons",
  description: "A printer icon pops in as a sheet of paper slides out the top — for print and export actions.",
  tags: ["print", "printer", "icon", "export", "document"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.6, min: 0.3, max: 1.2, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { body, paper } = buildClips(settings);
    return { clips: [body, paper], totalDuration: (paper.delay ?? 0) + paper.duration + 0.3 };
  },
  Component: PrintComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { body, paper } = buildClips(settings);
    const bf = sampleClip(body, t);
    const pf = sampleClip(paper, t);
    const s = Number(settings.size) / 24;
    const cx = size.width / 2;
    const cy = size.height / 2;

    ctx.save();
    ctx.globalAlpha = Number(pf.opacity ?? 1);
    ctx.translate(0, Number(pf.y ?? 0) * s);
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = Number(pf.opacity ?? 1) * 0.15;
    ctx.fillRect(cx - 5 * s, cy - 10 * s, 10 * s, 6 * s);
    ctx.globalAlpha = Number(pf.opacity ?? 1);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 5 * s, cy - 10 * s, 10 * s, 6 * s);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.translate(cx, cy);
    ctx.scale(Number(bf.scale ?? 1), Number(bf.scale ?? 1));
    ctx.translate(-cx, -cy);
    ctx.fillStyle = String(settings.color);
    ctx.globalAlpha = Number(bf.opacity ?? 1) * 0.1;
    roundRect(ctx, cx - 8 * s, cy - 4 * s, 16 * s, 9 * s, 1.5 * s);
    ctx.fill();
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 1.6;
    roundRect(ctx, cx - 8 * s, cy - 4 * s, 16 * s, 9 * s, 1.5 * s);
    ctx.stroke();
    ctx.globalAlpha = Number(bf.opacity ?? 1) * 0.15;
    ctx.fillRect(cx - 5 * s, cy + 2 * s, 10 * s, 7 * s);
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 5 * s, cy + 2 * s, 10 * s, 7 * s);
    ctx.restore();
  },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
