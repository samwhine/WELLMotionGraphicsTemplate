import { MotionTemplate, TemplateSettings } from "@/lib/motion/registry";

// A soft, organic blob outline (fixed path — the "morph" comes from
// continuous scale/rotation breathing, avoiding fragile point-count
// interpolation between two different path shapes).
const BLOB_D =
  "M 44 4 C 66 2 90 18 92 42 C 94 66 76 90 50 92 C 26 94 4 74 4 48 C 4 24 22 6 44 4 Z";

function BlobMorphComponent({
  settings,
  currentTime,
}: {
  settings: TemplateSettings;
  bind: (id: string) => (el: HTMLElement | SVGElement | null) => void;
  currentTime: number;
}) {
  const speed = Number(settings.speed);
  const intensity = Number(settings.intensity);
  const scale = 1 + Math.sin(currentTime * speed) * 0.08 * intensity;
  const rotation = currentTime * speed * 6;
  const size = Number(settings.size);

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        style={{ transform: `rotate(${rotation}deg) scale(${scale})`, transformOrigin: "50% 50%" }}
      >
        <path d={BLOB_D} fill={String(settings.color)} />
      </svg>
    </div>
  );
}

export const blobMorphTemplate: MotionTemplate = {
  id: "blob-morph",
  name: "Blob Morph",
  category: "shapes",
  description: "A soft organic blob gently breathes and rotates — a decorative looping background accent.",
  tags: ["blob", "shape", "organic", "background", "loop"],
  style: ["Playful", "Minimal"],
  supportedFormats: ["9:16", "16:9", "1:1", "4:5"],
  controls: [
    { key: "size", label: "Size", type: "slider", group: "Style", default: 260, min: 80, max: 600, step: 10 },
    { key: "color", label: "Color", type: "color", group: "Style", default: "#5B8CFF" },
    { key: "speed", label: "Speed", type: "slider", group: "Animation", default: 0.6, min: 0.1, max: 2, step: 0.1 },
    { key: "intensity", label: "Intensity", type: "slider", group: "Animation", default: 1, min: 0.2, max: 2, step: 0.1 },
  ],
  render: (settings) => {
    const speed = Number(settings.speed) || 0.6;
    // Loop period for a sine breathing at `speed` rad/s is 2π / speed.
    return { clips: [], totalDuration: (Math.PI * 2) / speed };
  },
  Component: BlobMorphComponent,
  drawFrame: (ctx, settings, t, size) => {
    const speed = Number(settings.speed);
    const intensity = Number(settings.intensity);
    const scale = 1 + Math.sin(t * speed) * 0.08 * intensity;
    const rotation = t * speed * 6;
    const s = Number(settings.size);
    ctx.save();
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale((scale * s) / 96, (scale * s) / 96);
    ctx.translate(-48, -48);
    ctx.fillStyle = String(settings.color);
    ctx.fill(new Path2D(BLOB_D));
    ctx.restore();
  },
};
