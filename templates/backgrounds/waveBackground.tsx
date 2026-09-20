import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function WaveBackgroundComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const amplitude = Number(settings.amplitude);
  const wavelength = Number(settings.wavelength);
  const phase = currentTime * speed;

  const points: string[] = [];
  for (let x = 0; x <= 100; x += 2) {
    const y = 50 + Math.sin((x / wavelength) * Math.PI * 2 + phase) * amplitude;
    points.push(`${x},${y}`);
  }

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <polyline points={points.join(" ")} fill="none" stroke={String(settings.color)} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

export const waveBackgroundTemplate: MotionTemplate = {
  id: "wave-background",
  name: "Wave",
  category: "backgrounds",
  description: "A smooth sine wave drifts across the frame on a seamless loop — a calm, ambient backdrop line.",
  tags: ["wave", "background", "loop", "ambient", "line"],
  style: ["Minimal", "Cinematic"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "color", label: "Wave color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "amplitude", label: "Amplitude", type: "slider", group: "Style", default: 12, min: 2, max: 30, step: 1 },
    { key: "wavelength", label: "Wavelength", type: "slider", group: "Style", default: 30, min: 10, max: 60, step: 2 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 2, min: 0.5, max: 6, step: 0.5 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 2;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: WaveBackgroundComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const amplitude = Number(settings.amplitude);
    const wavelength = Number(settings.wavelength);
    const phase = t * speed;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let xPct = 0; xPct <= 100; xPct += 1) {
      const x = (xPct / 100) * size.width;
      const yPct = 50 + Math.sin((xPct / wavelength) * Math.PI * 2 + phase) * amplitude;
      const y = (yPct / 100) * size.height;
      if (xPct === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  },
};
