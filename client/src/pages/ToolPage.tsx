import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { ArrowLeft, Check, Copy, Download, Image as ImageIcon, MoveRight, Play, RefreshCw, Sparkles, Type, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { getTemplate } from "@/lib/templates";
import { aspectSize, renderFrame, type ProjectState } from "@/lib/motion";

const logoSrc = "/well-logo.png";

function ToolCanvas({ project, template, time }: { project: ProjectState; template: ReturnType<typeof getTemplate>; time: number }) {
  const size = aspectSize(project.aspect);
  const canvasRef = (node: HTMLCanvasElement | null) => {
    if (!node) return;
    node.width = size.width; node.height = size.height;
    const ctx = node.getContext("2d"); if (ctx) renderFrame(ctx, project, template, time);
  };
  return <canvas ref={canvasRef} className="tool-canvas" />;
}

const toolMeta = {
  "text-lab": { title: "TextLab", kicker: "Type in motion", description: "Build expressive title cards without touching a keyframe. Every parameter stays editable and deterministic.", template: "kinetic-split-text" },
  "chat-lab": { title: "ChatLab", kicker: "Conversation, composed", description: "Compose a local-first chat sequence with timing, tone, and a clear visual rhythm.", template: "imessage" },
  "notification-lab": { title: "NotificationLab", kicker: "Signals that land", description: "Design compact notification moments for product films, launches, and social overlays.", template: "ios-notification" },
  "background-lab": { title: "BackgroundLab", kicker: "Procedural atmosphere", description: "Generate a lightweight moving field from color, speed, density, and a seed. No video assets required.", template: "aurora" },
} as const;

type ToolKey = keyof typeof toolMeta;

export default function ToolPage() {
  const [, params] = useRoute("/tools/:tool");
  const [, navigate] = useLocation();
  const key = (params?.tool && params.tool in toolMeta ? params.tool : "text-lab") as ToolKey;
  const meta = toolMeta[key];
  const template = getTemplate(meta.template);
  useEffect(() => {
    const title = `${meta.title} — WELLMotionGraphicsTemplate`;
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", `${meta.description} A browser tool by WELLMotionGraphicsTemplate.`);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", `${window.location.origin}/tools/${key}`);
  }, [key, meta.description, meta.title]);
  const [text, setText] = useState(key === "chat-lab" ? "The new cut is ready." : key === "notification-lab" ? "Your export is ready to preview." : key === "background-lab" ? "Atmosphere / 01" : "Move with intention.");
  const [secondary, setSecondary] = useState("Craft a frame worth remembering.");
  const [accent, setAccent] = useState(template.accent);
  const [accent2, setAccent2] = useState(template.accent2);
  const [speed, setSpeed] = useState(1);
  const [density, setDensity] = useState(58);
  const [seed, setSeed] = useState(42);
  const [positionX, setPositionX] = useState(0);
  const [positionY, setPositionY] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [opacity, setOpacity] = useState(1);
  const project = useMemo<ProjectState>(() => ({ id: "tool-preview", name: meta.title, templateId: template.id, text, secondaryText: secondary, accent, accent2, background: "#080b12", aspect: key === "text-lab" ? "16:9" : "9:16", duration: 4, fps: 30, speed, scale: 1, positionX, positionY, rotation, opacity, seed }), [accent, accent2, key, meta.title, secondary, seed, speed, template.id, text, positionX, positionY, rotation, opacity]);
  const [time, setTime] = useState(1.2);

  const exportFrame = () => {
    const canvas = document.createElement("canvas"); const size = aspectSize(project.aspect); canvas.width = size.width; canvas.height = size.height; const ctx = canvas.getContext("2d"); if (!ctx) return; renderFrame(ctx, project, template, time); canvas.toBlob((blob) => { if (!blob) return; const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `${key}-frame.png`; a.click(); URL.revokeObjectURL(url); toast.success("Tool frame exported"); });
  };

  const recordVideo = async () => {
    if (!MediaRecorder) { toast.error("Browser ini tidak mendukung rekaman video."); return; }
    const size = aspectSize(project.aspect);
    const fps = 30;
    const durationSec = 4;
    const totalFrames = Math.max(1, Math.ceil(durationSec * fps));
    const frameMs = 1000 / fps;

    const canvas = document.createElement("canvas");
    canvas.width = size.width; canvas.height = size.height;
    const ctx = canvas.getContext("2d"); if (!ctx) return;

    const stream = canvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm; codecs=vp9" });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

    let frame = 0;
    let stopped = false;
    recorder.onstop = () => {
      stopped = true;
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${key}-video.webm`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Video diexport: ${key}-video.webm (${durationSec}s @ ${fps}fps)`);
    };

    recorder.start();

    const tick = () => {
      if (stopped || frame > totalFrames) { recorder.stop(); return; }
      const t = Math.min(frame / fps, durationSec);
      renderFrame(ctx, project, template, t);
      frame += 1;
      setTimeout(tick, frameMs);
    };
    tick();
  };

  const randomize = () => { setSeed(Math.floor(Math.random() * 10000)); setAccent(["#d9f99d", "#c4b5fd", "#fbcfe8", "#bae6fd"][Math.floor(Math.random() * 4)]); setAccent2(["#22c55e", "#8b5cf6", "#ec4899", "#06b6d4"][Math.floor(Math.random() * 4)]); toast.success("Seed and palette randomized"); };

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand-lockup"><img src={logoSrc} alt="WELL" /><span className="brand-divider" /><div><strong style={{ fontSize: "1.1rem" }}>WELLMotion</strong><span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>Creative tools</span></div></div>
      <nav className="topnav"><Link href="/">Editor</Link><Link href="/tools/text-lab" className={key === "text-lab" ? "nav-active" : ""}>TextLab</Link><Link href="/tools/chat-lab" className={key === "chat-lab" ? "nav-active" : ""}>ChatLab</Link><Link href="/tools/notification-lab" className={key === "notification-lab" ? "nav-active" : ""}>NotificationLab</Link><Link href="/tools/background-lab" className={key === "background-lab" ? "nav-active" : ""}>BackgroundLab</Link></nav>
      <button className="subtle-button" onClick={() => navigate("/")}><ArrowLeft size={14} /> Back to editor</button>
    </header>
    <main className="tool-layout">
      <section className="tool-intro">
        <span className="eyebrow">{meta.kicker}</span>
        <h1>{meta.title}</h1>
        <p>{meta.description}</p>
        <div className="tool-note"><Check size={14} /> Browser-only / no upload / same engine as export</div>
        <div className="tool-nav"><Link href="/tools/text-lab"><Type size={15} /> TextLab</Link><Link href="/tools/chat-lab"><MoveRight size={15} /> ChatLab</Link><Link href="/tools/notification-lab"><Sparkles size={15} /> NotificationLab</Link><Link href="/tools/background-lab"><WandSparkles size={15} /> BackgroundLab</Link></div>
      </section>
      <section className="tool-workbench">
        <div className="tool-preview">
          <div className="tool-preview-head"><span>Live preview</span><span>{project.aspect} · 30 FPS</span></div>
          <div className="tool-canvas-wrap"><ToolCanvas project={project} template={template} time={time} /></div>
          <div className="tool-preview-controls"><button className="play-button" onClick={() => setTime((value) => value >= 3.9 ? 0 : value + 0.35)}><Play size={14} fill="currentColor" /></button><input type="range" min="0" max="4" step="0.01" value={time} onChange={(event) => setTime(Number(event.target.value))} /><span>{time.toFixed(2)}s</span></div>
        </div>
        <div className="tool-controls panel-scroll">
          <div className="tool-controls-head"><span className="eyebrow">Parameters</span><button className="icon-button" onClick={randomize} title="Randomize"><RefreshCw size={15} /></button></div>
          <label><span>Primary text</span><textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} /></label>
          <label><span>Secondary text</span><input value={secondary} onChange={(event) => setSecondary(event.target.value)} /></label>
          <div className="control-grid">
            <label><span>Accent</span><div className="color-row"><label className="color-swatch" style={{ background: accent }}><input type="color" value={accent} onChange={(event) => setAccent(event.target.value)} /></label><code>{accent}</code></div></label>
            <label><span>Highlight</span><div className="color-row"><label className="color-swatch" style={{ background: accent2 }}><input type="color" value={accent2} onChange={(event) => setAccent2(event.target.value)} /></label><code>{accent2}</code></div></label>
          </div>
          <label><span>{key === "background-lab" ? "Density" : "Speed"}<small>{key === "background-lab" ? `${density}%` : `${speed.toFixed(2)}×`}</small></span><input type="range" min={key === "background-lab" ? 10 : 0.5} max={key === "background-lab" ? 100 : 1.6} step="0.01" value={key === "background-lab" ? density : speed} onChange={(event) => key === "background-lab" ? setDensity(Number(event.target.value)) : setSpeed(Number(event.target.value))} /></label>
          {key === "background-lab" && <label><span>Seed <small>{seed}</small></span><input type="range" min="1" max="999" step="1" value={seed} onChange={(event) => setSeed(Number(event.target.value))} /></label>}
          <label><span>Position X <small>{Math.round(positionX)} px</small></span><input type="range" min="-400" max="400" step="1" value={positionX} onChange={(event) => setPositionX(Number(event.target.value))} /></label>
          <label><span>Position Y <small>{Math.round(positionY)} px</small></span><input type="range" min="-400" max="400" step="1" value={positionY} onChange={(event) => setPositionY(Number(event.target.value))} /></label>
          <label><span>Rotation <small>{Math.round(rotation)}°</small></span><input type="range" min="-45" max="45" step="1" value={rotation} onChange={(event) => setRotation(Number(event.target.value))} /></label>
          <label><span>Opacity <small>{Math.round(opacity * 100)}%</small></span><input type="range" min="0" max="1" step="0.05" value={opacity} onChange={(event) => setOpacity(Number(event.target.value))} /></label>
          <div className="tool-actions"><button className="primary-button accent-key" onClick={recordVideo}><Download size={15} /> Export Video</button><button className="primary-button" onClick={exportFrame}><Download size={15} /> Export frame</button><button className="secondary-button" onClick={() => { navigator.clipboard?.writeText(JSON.stringify(project)); toast.success("Parameters copied"); }}><Copy size={15} /> Copy settings</button></div>
        </div>
      </section>
    </main>
  </div>;
}