import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function TextSearchComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const query = String(settings.query);
  const speed = Number(settings.speed);
  const typedChars = Math.min(query.length, Math.floor(currentTime * speed));
  const typeDone = currentTime - query.length / speed;
  const resultOpacity = Math.max(0, Math.min(1, typeDone / 0.3));
  const fontSize = Number(settings.fontSize);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 overflow-hidden px-14">
      <div
        className="flex w-full items-center gap-2"
        style={{ maxWidth: 420, background: String(settings.barColor), borderRadius: 10, padding: `${fontSize * 0.4}px ${fontSize * 0.6}px` }}
      >
        <svg width={fontSize * 0.8} height={fontSize * 0.8} viewBox="0 0 24 24" fill="none">
          <circle cx={10.5} cy={10.5} r={6.5} stroke={String(settings.iconColor)} strokeWidth={2} />
          <path d="M15.5 15.5L20 20" stroke={String(settings.iconColor)} strokeWidth={2} strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: fontSize * 0.7, color: String(settings.textColor), fontFamily: "Inter, system-ui, sans-serif" }}>
          {query.slice(0, typedChars)}
        </span>
      </div>
      <div style={{ opacity: resultOpacity, maxWidth: 420, width: "100%" }}>
        <div style={{ fontSize: fontSize * 0.55, color: String(settings.resultColor), fontWeight: 600 }}>{String(settings.resultTitle)}</div>
        <div style={{ fontSize: fontSize * 0.45, color: String(settings.resultSubColor), marginTop: 4 }}>{String(settings.resultSnippet)}</div>
      </div>
    </div>
  );
}

export const textSearchTemplate: MotionTemplate = {
  id: "text-search",
  name: "Text Search",
  category: "editorial",
  description: "A search bar types out a query, then a matching result fades in below — a live search demo.",
  tags: ["search", "editorial", "query", "results", "ui"],
  style: ["Minimal", "Digital"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "query", label: "Search query", type: "text", group: "Text", default: "best coffee shops" },
    { key: "resultTitle", label: "Result title", type: "text", group: "Text", default: "Top 10 Coffee Shops Near You" },
    { key: "resultSnippet", label: "Result snippet", type: "text", group: "Text", default: "Discover the best-rated local spots, open now." },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 26, min: 16, max: 48, step: 1 },
    { key: "textColor", label: "Query text color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "iconColor", label: "Icon color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "barColor", label: "Bar color", type: "color", group: "Style", default: "#16171B" },
    { key: "resultColor", label: "Result title color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "resultSubColor", label: "Result snippet color", type: "color", group: "Style", default: "#9AA0AC" },
    { key: "speed", label: "Chars per second", type: "slider", group: "Animation", default: 10, min: 4, max: 24, step: 1 },
  ],
  render: (settings) => {
    const query = String(settings.query);
    const speed = Number(settings.speed) || 10;
    return { clips: [], totalDuration: query.length / speed + 0.8 };
  },
  Component: TextSearchComponent,
  drawFrame: (ctx, settings, t, size) => {
    const query = String(settings.query);
    const speed = Number(settings.speed);
    const typedChars = Math.min(query.length, Math.floor(t * speed));
    const typeDone = t - query.length / speed;
    const resultOpacity = Math.max(0, Math.min(1, typeDone / 0.3));
    const fontSize = Number(settings.fontSize);
    const barW = Math.min(size.width * 0.8, 420);
    const barH = fontSize * 1.5;
    const barX = size.width / 2 - barW / 2;
    const barY = size.height * 0.4 - barH / 2;

    ctx.save();
    ctx.fillStyle = String(settings.barColor);
    roundRect(ctx, barX, barY, barW, barH, 10);
    ctx.fill();

    ctx.strokeStyle = String(settings.iconColor);
    ctx.lineWidth = 2;
    const iconX = barX + fontSize * 0.6;
    const iconY = barY + barH / 2;
    ctx.beginPath();
    ctx.arc(iconX, iconY - 2, fontSize * 0.27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(iconX + fontSize * 0.2, iconY + fontSize * 0.16);
    ctx.lineTo(iconX + fontSize * 0.36, iconY + fontSize * 0.32);
    ctx.stroke();

    ctx.fillStyle = String(settings.textColor);
    ctx.font = `400 ${fontSize * 0.7}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(query.slice(0, typedChars), iconX + fontSize * 0.8, iconY);

    if (resultOpacity > 0) {
      ctx.globalAlpha = resultOpacity;
      const resultY = size.height * 0.4 + barH;
      ctx.font = `600 ${fontSize * 0.55}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = String(settings.resultColor);
      ctx.fillText(String(settings.resultTitle), barX, resultY + fontSize, barW);
      ctx.font = `400 ${fontSize * 0.45}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = String(settings.resultSubColor);
      ctx.fillText(String(settings.resultSnippet), barX, resultY + fontSize * 1.7, barW);
    }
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
