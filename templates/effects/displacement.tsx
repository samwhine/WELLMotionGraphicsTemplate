import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function DisplacementComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const duration = Number(settings.duration);
  const delay = Number(settings.delay);
  const local = currentTime - delay;
  const active = local >= 0 && local <= duration;
  const rows = 16;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      {Array.from({ length: rows }, (_, i) => {
        let offset = 0;
        if (active) {
          const rowPhase = local * 6 - i * 0.3;
          offset = Math.sin(rowPhase) * Number(settings.amount) * Math.max(0, 1 - local / duration);
        }
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top: `${(i / rows) * 100}%`,
              height: `${100 / rows}%`,
              left: 0,
              right: 0,
              transform: `translateX(${offset}px)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {i === Math.floor(rows / 2) && (
              <div style={{ fontSize: Number(settings.fontSize), fontWeight: 800, color: String(settings.color) }}>{String(settings.text)}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export const displacementTemplate: MotionTemplate = {
  id: "displacement-effect",
  name: "Displacement",
  category: "effects",
  description: "A horizontal ripple wave displaces rows of the frame once, then settles flat — a liquid shockwave.",
  tags: ["displacement", "ripple", "effect", "wave", "shockwave"],
  style: ["Digital", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "text", label: "Text", type: "text", group: "Text", default: "IMPACT" },
    { key: "fontSize", label: "Font size", type: "slider", group: "Text", default: 56, min: 24, max: 140, step: 2 },
    { key: "color", label: "Color", type: "color", group: "Text", default: "#F4F5F7" },
    { key: "backgroundColor", label: "Background", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "amount", label: "Amount", type: "slider", group: "Animation", default: 40, min: 10, max: 100, step: 5 },
    { key: "duration", label: "Duration", type: "slider", group: "Animation", default: 0.8, min: 0.3, max: 1.6, step: 0.05 },
    { key: "delay", label: "Delay", type: "slider", group: "Animation", default: 0, min: 0, max: 1.5, step: 0.05 },
  ],
  render: (settings) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    return { clips: [], totalDuration: delay + duration + 0.3 };
  },
  Component: DisplacementComponent,
  drawFrame: (ctx, settings, t, size) => {
    const duration = Number(settings.duration);
    const delay = Number(settings.delay);
    const local = t - delay;
    const active = local >= 0 && local <= duration;
    const rows = 16;
    const rowH = size.height / rows;
    const text = String(settings.text);
    const fontSize = Number(settings.fontSize);

    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = String(settings.color);

    const midRow = Math.floor(rows / 2);
    for (let i = 0; i < rows; i++) {
      let offset = 0;
      if (active) {
        const rowPhase = local * 6 - i * 0.3;
        offset = Math.sin(rowPhase) * Number(settings.amount) * Math.max(0, 1 - local / duration);
      }
      if (i === midRow) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, i * rowH, size.width, rowH);
        ctx.clip();
        ctx.fillText(text, size.width / 2 + offset, size.height / 2);
        ctx.restore();
      }
    }
    ctx.restore();
  },
};
