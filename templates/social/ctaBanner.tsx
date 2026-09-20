import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("cta-banner", duration, [track("y", 40, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function CtaBannerComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-end justify-center overflow-hidden pb-[8%] px-6">
      <div
        ref={bind("cta-banner")}
        className="flex w-full items-center justify-between gap-4"
        style={{ maxWidth: 460, background: String(settings.bannerColor), borderRadius: 14, padding: fontSize * 0.5 }}
      >
        <span style={{ fontSize: fontSize * 0.75, fontWeight: 700, color: String(settings.textColor) }}>{String(settings.message)}</span>
        <span
          style={{
            background: String(settings.buttonColor),
            color: String(settings.buttonTextColor),
            fontSize: fontSize * 0.6,
            fontWeight: 700,
            padding: `${fontSize * 0.3}px ${fontSize * 0.6}px`,
            borderRadius: 999,
            whiteSpace: "nowrap",
          }}
        >
          {String(settings.buttonLabel)}
        </span>
      </div>
    </div>
  );
}

export const ctaBannerTemplate: MotionTemplate = {
  id: "cta-banner",
  name: "CTA",
  category: "social",
  description: "A full-width call-to-action banner with a button slides up from the bottom — for offers and prompts.",
  tags: ["cta", "banner", "social", "button", "promo"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "message", label: "Message", type: "text", group: "Text", default: "Limited time offer" },
    { key: "buttonLabel", label: "Button label", type: "text", group: "Text", default: "Shop now" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 24, min: 14, max: 44, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "bannerColor", label: "Banner color", type: "color", group: "Style", default: "#16171B" },
    { key: "buttonColor", label: "Button color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "buttonTextColor", label: "Button text color", type: "color", group: "Style", default: "#FFFFFF" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.4 };
  },
  Component: CtaBannerComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const w = Math.min(size.width * 0.9, 460);
    const h = fontSize * 2.2;
    const left = size.width / 2 - w / 2;
    const top = size.height * 0.85 - h + y;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(settings.bannerColor);
    roundRect(ctx, left, top, w, h, 14);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${fontSize * 0.75}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.textColor);
    ctx.fillText(String(settings.message), left + fontSize * 0.5, top + h / 2, w * 0.55);

    const btnLabel = String(settings.buttonLabel);
    ctx.font = `700 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
    const btnW = ctx.measureText(btnLabel).width + fontSize * 1.2;
    const btnH = fontSize * 1.2;
    const btnX = left + w - btnW - fontSize * 0.5;
    const btnY = top + h / 2 - btnH / 2;
    ctx.fillStyle = String(settings.buttonColor);
    roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2);
    ctx.fill();
    ctx.fillStyle = String(settings.buttonTextColor);
    ctx.textAlign = "center";
    ctx.fillText(btnLabel, btnX + btnW / 2, btnY + btnH / 2);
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
