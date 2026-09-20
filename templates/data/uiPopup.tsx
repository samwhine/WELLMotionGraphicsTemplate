import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, Track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const backdrop = makeClip("popup-backdrop", duration * 0.6, [{ property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1, easing: "linear" }] }] as Track[], delay);
  const modal = makeClip(
    "popup-modal",
    duration,
    [
      { property: "scale", keyframes: [{ time: 0, value: 0.85 }, { time: 0.7, value: 1.02, easing: "cubicOut" }, { time: 1, value: 1, easing: "cubicOut" }] },
      { property: "opacity", keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: 1, easing: "linear" }] },
    ] as Track[],
    delay + duration * 0.15
  );
  return { backdrop, modal };
}

function UiPopupComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div ref={bind("popup-backdrop")} className="absolute inset-0" style={{ background: "rgba(0,0,0,0.6)" }} />
      <div
        ref={bind("popup-modal")}
        style={{
          background: String(settings.modalColor),
          borderRadius: 16,
          padding: fontSize,
          width: "70%",
          maxWidth: 380,
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: fontSize * 1.1, fontWeight: 700, color: String(settings.titleColor), marginBottom: 8 }}>{String(settings.title)}</div>
        <div style={{ fontSize: fontSize * 0.65, color: String(settings.bodyColor) }}>{String(settings.body)}</div>
        <div
          style={{
            marginTop: fontSize,
            background: String(settings.buttonColor),
            color: "#FFFFFF",
            borderRadius: 999,
            padding: `${fontSize * 0.4}px 0`,
            fontSize: fontSize * 0.6,
            fontWeight: 700,
          }}
        >
          {String(settings.buttonLabel)}
        </div>
      </div>
    </div>
  );
}

export const uiPopupTemplate: MotionTemplate = {
  id: "ui-popup",
  name: "UI Popup",
  category: "data",
  description: "A modal dialog scales in over a dimmed backdrop — for confirmations, alerts, and app walkthroughs.",
  tags: ["popup", "modal", "dialog", "ui", "data"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "title", label: "Title", type: "text", group: "Text", default: "Delete item?" },
    { key: "body", label: "Body text", type: "text", group: "Text", default: "This action cannot be undone." },
    { key: "buttonLabel", label: "Button label", type: "text", group: "Text", default: "Confirm" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 24, min: 14, max: 44, step: 1 },
    { key: "titleColor", label: "Title color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "bodyColor", label: "Body color", type: "color", group: "Style", default: "rgba(11,12,15,0.6)" },
    { key: "modalColor", label: "Modal color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "buttonColor", label: "Button color", type: "color", group: "Style", default: "#FF5B5B" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.5, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { backdrop, modal } = buildClips(settings);
    return { clips: [backdrop, modal], totalDuration: (modal.delay ?? 0) + modal.duration + 0.4 };
  },
  Component: UiPopupComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { backdrop, modal } = buildClips(settings);
    const bf = sampleClip(backdrop, t);
    const mf = sampleClip(modal, t);
    const fontSize = Number(settings.fontSize);

    ctx.save();
    ctx.globalAlpha = Number(bf.opacity ?? 1);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 0, size.width, size.height);

    ctx.globalAlpha = Number(mf.opacity ?? 1);
    const scale = Number(mf.scale ?? 1);
    const w = Math.min(size.width * 0.7, 380);
    const h = fontSize * 5.5;
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale, scale);
    const left = -w / 2;
    const top = -h / 2;
    ctx.fillStyle = String(settings.modalColor);
    roundRect(ctx, left, top, w, h, 16);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.font = `700 ${fontSize * 1.1}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.titleColor);
    ctx.fillText(String(settings.title), 0, top + fontSize * 1.2, w * 0.85);
    ctx.font = `400 ${fontSize * 0.65}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.bodyColor);
    ctx.fillText(String(settings.body), 0, top + fontSize * 2.2, w * 0.85);

    const btnY = top + h - fontSize * 1.2;
    const btnH = fontSize * 1.1;
    ctx.fillStyle = String(settings.buttonColor);
    roundRect(ctx, left + fontSize * 0.6, btnY - btnH / 2, w - fontSize * 1.2, btnH, btnH / 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${fontSize * 0.6}px Inter, system-ui, sans-serif`;
    ctx.fillText(String(settings.buttonLabel), 0, btnY);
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
