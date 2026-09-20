import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip("link-bio", duration, [track("y", 14, 0, "cubicOut"), track("opacity", 0, 1, "easeOut")], delay);
}

function LinkInBioComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden px-14">
      <div
        ref={bind("link-bio")}
        style={{
          width: "100%",
          maxWidth: 340,
          background: String(settings.buttonColor),
          color: String(settings.textColor),
          fontSize,
          fontWeight: 600,
          padding: `${fontSize * 0.55}px ${fontSize * 0.8}px`,
          borderRadius: 999,
          textAlign: "center",
        }}
      >
        {String(settings.label)}
      </div>
    </div>
  );
}

export const linkInBioTemplate: MotionTemplate = {
  id: "link-in-bio",
  name: "Link in Bio",
  category: "social",
  description: "A rounded link button slides up into place — for 'link in bio' CTAs and profile link lists.",
  tags: ["link", "bio", "social", "button", "cta"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "1:1", "4:5"],
  controls: [
    { key: "label", label: "Label", type: "text", group: "Text", default: "Shop the collection" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 22, min: 14, max: 40, step: 1 },
    { key: "textColor", label: "Text color", type: "color", group: "Text", default: "#0B0C0F" },
    { key: "buttonColor", label: "Button color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.45, min: 0.2, max: 1, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) + 0.3 };
  },
  Component: LinkInBioComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const y = Number(frame.y ?? 0);
    const opacity = Number(frame.opacity ?? 1);
    const fontSize = Number(settings.fontSize);
    const label = String(settings.label);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    const w = Math.min(size.width * 0.8, 340);
    const h = fontSize + fontSize * 0.55 * 2;
    const x = size.width / 2 - w / 2;
    const cy = size.height / 2 + y;
    const top = cy - h / 2;
    const r = h / 2;

    ctx.fillStyle = String(settings.buttonColor);
    ctx.beginPath();
    ctx.moveTo(x + r, top);
    ctx.arcTo(x + w, top, x + w, top + h, r);
    ctx.arcTo(x + w, top + h, x, top + h, r);
    ctx.arcTo(x, top + h, x, top, r);
    ctx.arcTo(x, top, x + w, top, r);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = String(settings.textColor);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, size.width / 2, cy, w * 0.9);
    ctx.restore();
  },
};
