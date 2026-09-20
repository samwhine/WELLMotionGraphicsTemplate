import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("music-player", duration, [track("y", 20, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function MusicPlayerComponent({
  settings,
  bind,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const fontSize = Number(settings.fontSize);
  const playProgress = (currentTime * Number(settings.playSpeed)) % 1;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-10">
      <div
        ref={bind("music-player")}
        className="flex w-full items-center gap-3"
        style={{ maxWidth: 360, background: String(settings.cardColor), borderRadius: 14, padding: fontSize * 0.6 }}
      >
        <div style={{ width: fontSize * 2.4, height: fontSize * 2.4, borderRadius: 8, background: String(settings.artColor), flexShrink: 0 }} />
        <div className="flex flex-1 flex-col gap-1.5 overflow-hidden">
          <div style={{ fontSize: fontSize * 0.8, fontWeight: 700, color: String(settings.textColor), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {String(settings.title)}
          </div>
          <div style={{ fontSize: fontSize * 0.6, color: String(settings.subColor) }}>{String(settings.artist)}</div>
          <div style={{ height: 3, width: "100%", background: String(settings.trackColor), borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${playProgress * 100}%`, height: "100%", background: String(settings.accentColor) }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export const musicPlayerTemplate: MotionTemplate = {
  id: "music-player",
  name: "Music Player",
  category: "audio",
  description: "A compact music player card slides up with album art, title, artist, and a looping progress bar.",
  tags: ["music", "player", "audio", "card", "now playing"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "title", label: "Track title", type: "text", group: "Text", default: "Midnight Drive" },
    { key: "artist", label: "Artist", type: "text", group: "Text", default: "Nova Waves" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 22, min: 14, max: 40, step: 1 },
    { key: "textColor", label: "Title color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "subColor", label: "Artist color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "cardColor", label: "Card color", type: "color", group: "Style", default: "#16171B" },
    { key: "artColor", label: "Album art color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "trackColor", label: "Progress track", type: "color", group: "Style", default: "#2A2B30" },
    { key: "accentColor", label: "Progress fill", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "playSpeed", label: "Progress speed", type: "slider", group: "Animation", default: 0.3, min: 0.1, max: 1, step: 0.05 },
    { key: "duration", label: "Entrance duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    const playSpeed = Number(settings.playSpeed) || 0.3;
    const entrance = (Number(settings.delay) || 0) + Number(settings.duration) + 0.2;
    return { clips: [clip], totalDuration: Math.max(entrance, 1 / playSpeed) };
  },
  Component: MusicPlayerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const playProgress = (t * Number(settings.playSpeed)) % 1;
    const w = Math.min(size.width * 0.85, 360);
    const artSize = fontSize * 2.4;
    const pad = fontSize * 0.6;
    const h = artSize + pad * 2;
    const left = size.width / 2 - w / 2;
    const top = size.height / 2 - h / 2 + y;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.cardColor);
    roundRect(ctx, left, top, w, h, 14);
    ctx.fill();

    const artX = left + pad;
    const artY = top + pad;
    ctx.fillStyle = String(settings.artColor);
    roundRect(ctx, artX, artY, artSize, artSize, 8);
    ctx.fill();

    const textX = artX + artSize + pad;
    ctx.textAlign = "left";
    ctx.font = `700 ${fontSize * 0.8}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.textColor);
    ctx.fillText(String(settings.title), textX, top + h * 0.35, w - (textX - left) - pad);
    ctx.font = `400 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.subColor);
    ctx.fillText(String(settings.artist), textX, top + h * 0.55);

    const barY = top + h * 0.75;
    const barW = w - (textX - left) - pad;
    ctx.fillStyle = String(settings.trackColor);
    ctx.fillRect(textX, barY, barW, 3);
    ctx.fillStyle = String(settings.accentColor);
    ctx.fillRect(textX, barY, barW * playProgress, 3);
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
