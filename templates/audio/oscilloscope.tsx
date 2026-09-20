import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

function OscilloscopeComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const amplitude = Number(settings.amplitude);
  const frequency = Number(settings.frequency);
  const phase = currentTime * speed;

  const points: string[] = [];
  for (let x = 0; x <= 100; x += 1) {
    const y = 50 + Math.sin((x / 100) * Math.PI * 2 * frequency + phase) * amplitude * Math.sin((x / 100) * Math.PI);
    points.push(`${x},${y}`);
  }

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: String(settings.backgroundColor) }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <line x1={0} y1={50} x2={100} y2={50} stroke={String(settings.gridColor)} strokeWidth={0.3} />
        <polyline points={points.join(" ")} fill="none" stroke={String(settings.color)} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

export const oscilloscopeTemplate: MotionTemplate = {
  id: "oscilloscope",
  name: "Oscilloscope",
  category: "audio",
  description: "A scrolling sine waveform pulses across a center line, looping — a classic audio scope readout.",
  tags: ["oscilloscope", "waveform", "audio", "loop", "scope"],
  style: ["Digital", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "backgroundColor", label: "Background color", type: "color", group: "Style", default: "#0B0C0F" },
    { key: "gridColor", label: "Line color", type: "color", group: "Style", default: "rgba(255,255,255,0.15)" },
    { key: "color", label: "Wave color", type: "color", group: "Style", default: "#5BE07A" },
    { key: "amplitude", label: "Amplitude", type: "slider", group: "Style", default: 25, min: 5, max: 40, step: 1 },
    { key: "frequency", label: "Frequency", type: "slider", group: "Style", default: 4, min: 1, max: 10, step: 1 },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 4, min: 1, max: 10, step: 0.5 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 4;
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: OscilloscopeComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const amplitude = Number(settings.amplitude);
    const frequency = Number(settings.frequency);
    const phase = t * speed;
    ctx.save();
    ctx.fillStyle = String(settings.backgroundColor);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.strokeStyle = String(settings.gridColor);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, size.height / 2);
    ctx.lineTo(size.width, size.height / 2);
    ctx.stroke();

    ctx.strokeStyle = String(settings.color);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let xPct = 0; xPct <= 100; xPct += 1) {
      const x = (xPct / 100) * size.width;
      const yPct = 50 + Math.sin((xPct / 100) * Math.PI * 2 * frequency + phase) * amplitude * Math.sin((xPct / 100) * Math.PI);
      const y = (yPct / 100) * size.height;
      if (xPct === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  },
};
