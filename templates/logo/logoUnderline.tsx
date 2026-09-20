import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClips(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const word = makeClip("logo-underline-word", duration * 0.6, [track("opacity", 0, 1, "easeOut")], delay);
  const line = makeClip("logo-underline-line", duration * 0.5, [track("scaleX", 0, 1, "cubicOut")], delay + duration * 0.4);
  return { word, line };
}

function LogoUnderlineComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const fontSize = Number(settings.fontSize);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <div ref={bind("logo-underline-word")} style={{ fontSize, fontWeight: 700, letterSpacing: "-0.01em", color: String(settings.color) }}>
        {String(settings.text)}
      </div>
      <div
        ref={bind("logo-underline-line")}
        style={{ width: fontSize * 2, height: 3, background: String(settings.accentColor), transformOrigin: "center", borderRadius: 2 }}
      />
    </div>
  );
}

export const logoUnderlineTemplate: MotionTemplate = {
  id: "logo-underline",
  name: "Logo Underline",
  category: "logo",
  description: "A wordmark fades in, then a clean centered underline draws beneath it — a simple, confident sign-off.",
  tags: ["logo", "brand", "underline", "wordmark", "minimal"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Wordmark", type: "text", group: "Text", default: "WELL Motion Graphics Template" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "accentColor", label: "Underline color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 1.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const { word, line } = buildClips(settings);
    return { clips: [word, line], totalDuration: (line.delay ?? 0) + line.duration + 0.4 };
  },
  Component: LogoUnderlineComponent,
  drawFrame: (ctx, settings, t, size) => {
    const { word, line } = buildClips(settings);
    const wf = sampleClip(word, t);
    const lf = sampleClip(line, t);
    const fontSize = Number(settings.fontSize);

    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = Number(wf.opacity ?? 1);
    ctx.fillStyle = String(settings.color);
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(settings.text), size.width / 2, size.height / 2 - fontSize * 0.35);

    ctx.globalAlpha = 1;
    const lineW = fontSize * 2 * Number(lf.scaleX ?? 1);
    ctx.fillStyle = String(settings.accentColor);
    ctx.fillRect(size.width / 2 - lineW / 2, size.height / 2 + fontSize * 0.35, lineW, 3);
    ctx.restore();
  },
};
