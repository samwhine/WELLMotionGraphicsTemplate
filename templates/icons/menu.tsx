import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function menuFrame(seconds: number, period: number) {
  const cycle = (seconds % period) / period;
  const p = cycle < 0.5 ? cycle * 2 : 2 - cycle * 2; // 0->1->0
  return p;
}

function MenuComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const period = Number(settings.period);
  const p = menuFrame(currentTime, period);
  const size = Number(settings.size);

  const topY = 6 + p * 6;
  const topRot = p * 45;
  const botY = 18 - p * 6;
  const botRot = -p * 45;
  const midOpacity = 1 - p;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <line x1={4} y1={topY} x2={20} y2={topY} stroke={String(settings.color)} strokeWidth={2} strokeLinecap="round" style={{ transformOrigin: "12px 12px", transform: `rotate(${topRot}deg)` }} />
        <line x1={4} y1={12} x2={20} y2={12} stroke={String(settings.color)} strokeWidth={2} strokeLinecap="round" opacity={midOpacity} />
        <line x1={4} y1={botY} x2={20} y2={botY} stroke={String(settings.color)} strokeWidth={2} strokeLinecap="round" style={{ transformOrigin: "12px 12px", transform: `rotate(${botRot}deg)` }} />
      </svg>
    </div>
  );
}

export const menuTemplate: MotionTemplate = {
  id: "menu-icon",
  name: "Menu",
  category: "icons",
  description: "A hamburger menu morphs into an X and back, looping — for navigation and menu toggles.",
  tags: ["menu", "hamburger", "icon", "ui", "loop", "navigation"],
  style: ["Minimal", "Corporate"],
  supportedFormats: ["1:1", "9:16", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 120, min: 40, max: 280, step: 4 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#F4F5F7" },
    { key: "period", label: "Cycle length", type: "slider", group: "Animation", default: 1.6, min: 0.6, max: 3, step: 0.1 },
  ],
  render: (settings) => {
    const period = Number(settings.period) || 1.6;
    return { clips: [], totalDuration: period };
  },
  Component: MenuComponent,
  drawFrame: (ctx, settings, t, size) => {
    const period = Number(settings.period);
    const p = menuFrame(t, period);
    const s = Number(settings.size) / 24;
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.scale(s, s);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";

    ctx.save();
    ctx.rotate((p * 45 * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(-8, -12 + 6 + p * 6);
    ctx.lineTo(8, -12 + 6 + p * 6);
    ctx.stroke();
    ctx.restore();

    ctx.globalAlpha = 1 - p;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.rotate((-p * 45 * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(-8, -12 + 18 - p * 6);
    ctx.lineTo(8, -12 + 18 - p * 6);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  },
};
