import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";
import { makeClip } from "@/lib/motion/primitives";
import { sampleClip, track } from "@/lib/motion/keyframes";

function buildClip(settings: TemplateSettings) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  return makeClip(
    "article-zoom",
    duration,
    [track("scale", 1, Number(settings.zoomTo), "cubicOut"), track("opacity", 1, 1, "linear")],
    delay
  );
}

function ArticleZoomComponent({
  settings,
  bind,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
}) {
  const lines = [100, 88, 94, 70, 82, 60];
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.pageColor) }}>
      <div ref={bind("article-zoom")} className="flex h-full w-full flex-col items-start justify-center gap-2.5 px-16">
        <div style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.headlineColor), marginBottom: 8 }}>
          {String(settings.headline)}
        </div>
        {lines.map((w, i) => (
          <div key={i} style={{ width: `${w}%`, height: Number(settings.fontSize) * 0.22, background: String(settings.lineColor), borderRadius: 2 }} />
        ))}
      </div>
    </div>
  );
}

export const articleZoomTemplate: MotionTemplate = {
  id: "article-zoom",
  name: "Article Zoom",
  category: "editorial",
  description: "The page slowly pushes in on a headline and its body text — a subtle, editorial documentary zoom.",
  tags: ["article", "zoom", "editorial", "document", "push"],
  style: ["Editorial", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "headline", label: "Headline", type: "text", group: "Text", default: "Markets rally on rate news" },
    { key: "fontSize", label: "Headline size", type: "slider", group: "Text", default: 34, min: 18, max: 64, step: 2 },
    { key: "headlineColor", label: "Headline color", type: "color", group: "Text", default: "#0B0C0F" },
    { key: "lineColor", label: "Body line color", type: "color", group: "Style", default: "rgba(11,12,15,0.35)" },
    { key: "pageColor", label: "Page color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "zoomTo", label: "Zoom amount", type: "slider", group: "Animation", default: 1.15, min: 1.02, max: 1.4, step: 0.01 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 2, min: 0.8, max: 4, step: 0.1 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const clip = buildClip(settings);
    return { clips: [clip], totalDuration: (Number(settings.delay) || 0) + Number(settings.duration) };
  },
  Component: ArticleZoomComponent,
  drawFrame: (ctx, settings, t, size) => {
    const clip = buildClip(settings);
    const frame = sampleClip(clip, t);
    const scale = Number(frame.scale ?? 1);
    const fontSize = Number(settings.fontSize);
    const lines = [100, 88, 94, 70, 82, 60];

    ctx.save();
    ctx.fillStyle = String(settings.pageColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-size.width / 2, -size.height / 2);

    const left = size.width * 0.14;
    let y = size.height * 0.38;
    ctx.textAlign = "left";
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = String(settings.headlineColor);
    ctx.fillText(String(settings.headline), left, y);
    y += fontSize * 0.9;

    const lineH = fontSize * 0.22;
    const gap = fontSize * 0.3;
    ctx.fillStyle = String(settings.lineColor);
    lines.forEach((w) => {
      ctx.fillRect(left, y, (size.width * 0.72 * w) / 100, lineH);
      y += lineH + gap;
    });
    ctx.restore();
  },
};
