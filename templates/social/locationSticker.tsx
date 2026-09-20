import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

const TRACKS: Track[] = [
  { property: "y", keyframes: [{ time: 0, value: -10 }, { time: 0.6, value: 0, easing: "cubicOut" }, { time: 0.8, value: -3, easing: "cubicOut" }, { time: 1, value: 0, easing: "cubicOut" }] },
  { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
];

function buildClip(settings: TemplateSettings) {
  return makeClip("location-sticker", Number(settings.duration), TRACKS, Number(settings.delay));
}

function LocationStickerComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <div
        ref={bind("location-sticker")}
        className="flex items-center gap-2"
        style={{ background: String(settings.badgeColor), borderRadius: 999, padding: `${fontSize * 0.4}px ${fontSize * 0.7}px` }}
      >
        <svg width={fontSize} height={fontSize} viewBox="0 0 24 24" fill={String(settings.textColor)}>
          <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
        </svg>
        <span style={{ fontSize: fontSize * 0.85, fontWeight: 600, color: String(settings.textColor) }}>{String(settings.place)}</span>
      </div>
    </div>
  );
}

export const locationStickerTemplate: MotionTemplate = {
  id: "location-sticker",
  name: "Location Sticker",
  category: "social",
  description: "A location pin badge drops in with a light bounce and settles — for tagging a place in a story.",
  tags: ["location", "sticker", "social", "pin", "geotag"],
  style: ["Minimal", "Playful"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "place", label: "Place name", type: "text", group: "Text", default: "Jakarta, Indonesia" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 24, min: 14, max: 44, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "badgeColor", label: "Badge color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => ({ clips: [buildClip(settings)], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 }),
  Component: LocationStickerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const place = String(settings.place);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.font = `600 ${fontSize * 0.85}px Inter, system-ui, sans-serif`;
    const textW = ctx.measureText(place).width;
    const iconGap = fontSize * 0.3;
    const padX = fontSize * 0.7;
    const padY = fontSize * 0.4;
    const w = fontSize + iconGap + textW + padX * 2;
    const h = fontSize + padY * 2;
    const cx = size.width / 2;
    const cy = size.height / 2 + y;
    const left = cx - w / 2;
    const top = cy - h / 2;
    const r = h / 2;

    ctx.fillStyle = String(settings.badgeColor);
    ctx.beginPath();
    ctx.moveTo(left + r, top);
    ctx.arcTo(left + w, top, left + w, top + h, r);
    ctx.arcTo(left + w, top + h, left, top + h, r);
    ctx.arcTo(left, top + h, left, top, r);
    ctx.arcTo(left, top, left + w, top, r);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(left + padX, cy - fontSize / 2);
    ctx.scale(fontSize / 24, fontSize / 24);
    ctx.fillStyle = String(settings.textColor);
    ctx.fill(new Path2D("M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"));
    ctx.restore();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = String(settings.textColor);
    ctx.fillText(place, left + padX + fontSize + iconGap, cy);
    ctx.restore();
  },
};
