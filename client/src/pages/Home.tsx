import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowDownToLine,
  ArrowUpRight,
  ChevronDown,
  CircleHelp,
  Copy,
  Download,
  Film,
  FolderOpen,
  Gauge,
  Grid2X2,
  Image as ImageIcon,
  Keyboard,
  Layers3,
  Menu,
  MoreHorizontal,
  MousePointer2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  SquareStack,
  Undo2,
  Redo2,
  Upload,
  WandSparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getTemplate, templates, categories, type MotionTemplate } from "@/lib/templates";
import { aspectSize, renderFrame, type ProjectState } from "@/lib/motion";

const logoSrc = "/well-logo.png";
const defaultText = "Make motion feel easy.";

const makeProject = (template: MotionTemplate): ProjectState => ({
  id: `project-${Date.now()}`,
  name: `${template.name} Project`,
  templateId: template.id,
  text: defaultText,
  secondaryText: "The new cut is ready.",
  accent: template.accent,
  accent2: template.accent2,
  background: "#080b12",
  aspect: template.aspect,
  duration: template.duration,
  fps: template.fps,
  speed: 1,
  seed: Math.floor(Math.random() * 999),
});

function MotionCanvas({ project, template, time, className = "" }: { project: ProjectState; template: MotionTemplate; time: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const { width, height } = aspectSize(project.aspect);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const paint = () => renderFrame(ctx, project, template, time);
    paint();
    if (project.imageUrl) {
      const image = new Image();
      image.onload = paint;
      image.src = project.imageUrl;
    }
  }, [project, template, time]);
  return <canvas ref={ref} className={`motion-canvas ${className}`} aria-label={`${template.name} preview`} />;
}

function TemplateCard({ template, selected, onSelect }: { template: MotionTemplate; selected: boolean; onSelect: () => void }) {
  const previewProject = useMemo(() => ({ ...makeProject(template), aspect: "16:9" as const }), [template]);
  return (
    <button className={`template-card ${selected ? "template-card-active" : ""}`} onClick={onSelect}>
      <div className="template-card-preview">
        <MotionCanvas project={previewProject} template={template} time={1.15} />
        <span className="template-card-play"><Play size={11} fill="currentColor" /></span>
      </div>
      <div className="template-card-body">
        <span className="eyebrow">{template.category}</span>
        <strong>{template.name}</strong>
        <span className="template-card-meta">{template.personality} <span>·</span> {template.duration.toFixed(1)}s</span>
      </div>
    </button>
  );
}

function FieldLabel({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return <div className="field-label"><span>{children}</span>{hint && <span className="field-hint">{hint}</span>}</div>;
}

function Home() {
  const [location, navigate] = useLocation();
  const [selectedId, setSelectedId] = useState("smooth-text-reveal");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"template" | "studio">("template");
  const [project, setProject] = useState<ProjectState>(() => makeProject(getTemplate("smooth-text-reveal")));
  const [time, setTime] = useState(0.82);
  const [playing, setPlaying] = useState(true);
  const [showCommand, setShowCommand] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"templates" | "inspector" | null>(null);
  const [history, setHistory] = useState<ProjectState[]>([]);
  const [future, setFuture] = useState<ProjectState[]>([]);
  const animationRef = useRef<number | null>(null);
  const lastTick = useRef<number | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const routeTemplateId = location.startsWith("/templates/") ? location.split("/").pop() : undefined;

  const template = getTemplate(selectedId);
  const filteredTemplates = useMemo(() => templates.filter((item) => {
    const matchesCategory = category === "All" || item.category === category;
    const query = search.toLowerCase().trim();
    return matchesCategory && (!query || `${item.name} ${item.description} ${item.tags.join(" ")}`.toLowerCase().includes(query));
  }), [category, search]);

  useEffect(() => {
    if (!routeTemplateId || routeTemplateId === selectedId) return;
    const routeTemplate = getTemplate(routeTemplateId);
    if (routeTemplate.id === routeTemplateId) {
      setSelectedId(routeTemplate.id);
      setProject(makeProject(routeTemplate));
      setTime(0);
    }
  }, [routeTemplateId, selectedId]);

  useEffect(() => {
    const isTemplatePage = location.startsWith("/templates/");
    const title = isTemplatePage ? `${template.name} — WELLMotionGraphicsTemplate by Samuel Extehines Heydemans` : "WELLMotionGraphicsTemplate — Samuel Extehines Heydemans";
    const description = isTemplatePage ? `${template.description} Create it in WELLMotionGraphicsTemplate by Samuel Extehines Heydemans.` : "WELLMotionGraphicsTemplate is a browser-based motion graphics template engine and creative motion studio by Samuel Extehines Heydemans.";
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", `${window.location.origin}${location}`);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", `${window.location.origin}${location}`);
  }, [location, template]);

  const commit = (next: ProjectState) => {
    setHistory((items) => [...items.slice(-39), project]);
    setFuture([]);
    setProject(next);
  };
  const updateProject = (patch: Partial<ProjectState>) => commit({ ...project, ...patch });
  const selectTemplate = (next: MotionTemplate) => {
    setSelectedId(next.id);
    setProject({ ...makeProject(next), text: next.kind === "data" ? "Projected impact" : defaultText });
    setTime(0);
    navigate(`/templates/${next.id}`);
  };
  const reset = () => {
    setProject(makeProject(template));
    setTime(0);
    toast.success("Project reset to template defaults");
  };
  const duplicate = () => {
    setProject({ ...project, id: `project-${Date.now()}`, name: `${project.name} copy` });
    toast.success("Project duplicated");
  };
  const randomize = () => {
    const next = templates[Math.floor(Math.random() * templates.length)];
    setSelectedId(next.id);
    setProject({ ...makeProject(next), text: ["Make it move.", "A better way to animate.", "Built for the frame.", "Motion, made simple."][Math.floor(Math.random() * 4)] });
    setTime(0);
    toast.success(`Randomized to ${next.name}`);
  };
  const undo = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setFuture((items) => [...items, project]);
    setProject(previous);
    setHistory((items) => items.slice(0, -1));
    setSelectedId(previous.templateId);
  };
  const redo = () => {
    const next = future[future.length - 1];
    if (!next) return;
    setHistory((items) => [...items, project]);
    setProject(next);
    setFuture((items) => items.slice(0, -1));
    setSelectedId(next.templateId);
  };
  const exportProject = () => {
    const blob = new Blob([JSON.stringify({ version: 1, project }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${project.name.replace(/\s+/g, "-").toLowerCase()}.wellmotion.json`; anchor.click(); URL.revokeObjectURL(url);
    toast.success("Project JSON exported");
  };
  const exportPng = () => {
    const canvas = document.createElement("canvas");
    const { width, height } = aspectSize(project.aspect); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    renderFrame(ctx, project, template, time);
    canvas.toBlob((blob) => {
      if (!blob) { toast.error("PNG export was not available in this browser"); return; }
      const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${project.name.replace(/\s+/g, "-").toLowerCase()}.png`; anchor.click(); URL.revokeObjectURL(url); toast.success("PNG exported from the same motion engine");
    }, "image/png");
  };
  const importProject = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)); const next = parsed.project as ProjectState;
        if (!next?.templateId || !next?.text) throw new Error("invalid");
        setSelectedId(next.templateId); setProject(next); setTime(0); toast.success("Project imported locally");
      } catch { toast.error("That file is not a valid .wellmotion.json project"); }
    };
    reader.readAsText(file); event.target.value = "";
  };

  useEffect(() => {
    if (!playing) { lastTick.current = null; return; }
    const tick = (now: number) => {
      if (lastTick.current !== null) {
        const delta = (now - lastTick.current) / 1000;
        setTime((value) => (value + delta * project.speed) % project.duration);
      }
      lastTick.current = now;
      animationRef.current = requestAnimationFrame(tick);
    };
    animationRef.current = requestAnimationFrame(tick);
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
  }, [playing, project.duration, project.speed]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key === " " && target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") { event.preventDefault(); setPlaying((value) => !value); }
      if (event.key.toLowerCase() === "r" && target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") { setTime(0); }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setShowCommand(true); }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") { event.preventDefault(); exportProject(); }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "d") { event.preventDefault(); duplicate(); }
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  });

  const timeLabel = `${time.toFixed(2)}s / ${project.duration.toFixed(2)}s`;
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup"><img src={logoSrc} alt="WELL" /><span className="brand-divider" /><div><strong>WELLMotion</strong><span>Motion Graphics Template Engine</span></div></div>
        <nav className="topnav" aria-label="Primary navigation"><button className={mode === "template" ? "nav-active" : ""} onClick={() => setMode("template")}>Templates</button><button className={mode === "studio" ? "nav-active" : ""} onClick={() => setMode("studio")}>Studio <span className="beta-pill">BETA</span></button><button onClick={() => navigate("/tools/text-lab")}>Tools</button></nav>
        <div className="top-actions"><button className="icon-button desktop-only" title="Help"><CircleHelp size={16} /></button><button className="command-trigger desktop-only" onClick={() => setShowCommand(true)}><Keyboard size={14} /><span>Quick actions</span><kbd>⌘ K</kbd></button><button className="mobile-menu" onClick={() => setMobilePanel(mobilePanel ? null : "templates")}><Menu size={18} /></button></div>
      </header>

      <main className={`workspace ${mode === "studio" ? "workspace-studio" : ""}`}>
        <aside className={`template-sidebar ${mobilePanel === "templates" ? "mobile-visible" : ""}`}>
          <div className="sidebar-head"><div><span className="eyebrow">Library</span><h1>Templates</h1></div><button className="icon-button mobile-close" onClick={() => setMobilePanel(null)}><X size={16} /></button></div>
          <div className="search-box"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search templates" /><kbd>/</kbd></div>
          <div className="category-scroll">{categories.map((item) => <button key={item} className={category === item ? "category-active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
          <div className="library-stats"><span>{filteredTemplates.length} templates</span><span><Sparkles size={13} /> seeded previews</span></div>
          <div className="template-list">{filteredTemplates.map((item) => <TemplateCard key={item.id} template={item} selected={item.id === selectedId} onSelect={() => selectTemplate(item)} />)}</div>
          <div className="sidebar-foot"><button onClick={() => navigate("/tools/background-lab")}><WandSparkles size={14} /> Open BackgroundLab</button><div className="author-credit">Built by <strong>Samuel Extehines Heydemans</strong><a href="https://github.com/samwhine" rel="author me" target="_blank">github.com/samwhine</a></div></div>
        </aside>

        <section className="stage-panel">
          <div className="stage-toolbar"><div className="breadcrumb"><span>{mode === "studio" ? "Studio" : "Template Mode"}</span><ChevronDown size={13} /><strong>{template.name}</strong></div><div className="stage-toolbar-actions"><button className="subtle-button desktop-only" onClick={duplicate}><Copy size={14} /> Duplicate</button><button className="subtle-button desktop-only" onClick={randomize}><Shuffle size={14} /> Randomize</button><button className="subtle-button" onClick={reset}><RotateCcw size={14} /><span className="desktop-only">Reset</span></button></div></div>
          <div className="stage-canvas-wrap"><div className="stage-grid" /><div className="canvas-frame"><MotionCanvas project={project} template={template} time={time} /></div><div className="stage-caption"><span>{template.aspect} · {project.fps} FPS</span><span>{template.personality} motion</span></div></div>
          <div className="timeline-panel">
            <div className="timeline-controls"><button className="play-button" onClick={() => setPlaying((value) => !value)}>{playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}</button><button className="timeline-secondary" onClick={() => setTime(0)}>0:00</button><span className="timeline-time">{timeLabel}</span><div className="timeline-spacer" /><button className="timeline-secondary desktop-only">{project.fps} FPS</button><button className="timeline-secondary desktop-only"><Gauge size={14} /> 1×</button></div>
            <div className="timeline-track"><div className="timeline-ruler"><span>0s</span><span>{(project.duration / 2).toFixed(1)}s</span><span>{project.duration.toFixed(1)}s</span></div><input type="range" min="0" max={project.duration} step="0.01" value={time} onChange={(event) => { setPlaying(false); setTime(Number(event.target.value)); }} /><div className="timeline-layers"><div className="layer-row"><span className="layer-icon"><SquareStack size={13} /></span><strong>Scene</strong><div className="layer-bar" style={{ width: `${Math.max(36, time / project.duration * 100)}%` }} /></div><div className="layer-row layer-muted"><span className="layer-icon"><MousePointer2 size={13} /></span><span>Effects</span><div className="layer-bar layer-bar-dashed" /></div></div></div>
          </div>
        </section>

        <aside className={`inspector-panel ${mobilePanel === "inspector" ? "mobile-visible" : ""}`}>
          <div className="inspector-head"><div><span className="eyebrow">{mode === "studio" ? "Studio inspector" : "Quick edit"}</span><h2>{template.name}</h2></div><button className="icon-button mobile-close" onClick={() => setMobilePanel(null)}><X size={16} /></button></div>
          <p className="inspector-description">{template.description}</p>
          <div className="inspector-section"><div className="section-heading"><span>Content</span><span className="section-number">01</span></div><FieldLabel>Headline <span className="required-dot" /></FieldLabel><textarea value={project.text} onChange={(event) => updateProject({ text: event.target.value })} rows={2} /><FieldLabel hint="Secondary line">Supporting copy</FieldLabel><input value={project.secondaryText} onChange={(event) => updateProject({ secondaryText: event.target.value })} /></div>
          <div className="inspector-section"><div className="section-heading"><span>Motion</span><span className="section-number">02</span></div><FieldLabel>Personality <span className="field-hint">{template.personality}</span></FieldLabel><div className="motion-pills">{["Smooth", "Snappy", "Cinematic", "Playful"].map((item) => <button key={item} className={template.personality === item ? "motion-pill-active" : ""} onClick={() => updateProject({ speed: item === "Snappy" ? 1.22 : item === "Cinematic" ? 0.82 : item === "Playful" ? 1.08 : 1 })}>{item}</button>)}</div><FieldLabel hint={`${project.duration.toFixed(1)} sec`}>Duration</FieldLabel><input className="range-input" type="range" min="2" max="8" step="0.1" value={project.duration} onChange={(event) => updateProject({ duration: Number(event.target.value) })} /><div className="range-labels"><span>2s</span><span>8s</span></div></div>
          <div className="inspector-section"><div className="section-heading"><span>Canvas</span><span className="section-number">03</span></div><FieldLabel>Aspect ratio</FieldLabel><div className="select-shell"><select value={project.aspect} onChange={(event) => updateProject({ aspect: event.target.value as ProjectState["aspect"] })}><option value="9:16">9:16 · Vertical</option><option value="1:1">1:1 · Square</option><option value="4:5">4:5 · Portrait</option><option value="16:9">16:9 · Landscape</option><option value="4:3">4:3 · Classic</option></select><ChevronDown size={14} /></div><FieldLabel>Palette</FieldLabel><div className="color-row"><label className="color-swatch" style={{ background: project.accent }}><input type="color" value={project.accent} onChange={(event) => updateProject({ accent: event.target.value })} /></label><label className="color-swatch" style={{ background: project.accent2 }}><input type="color" value={project.accent2} onChange={(event) => updateProject({ accent2: event.target.value })} /></label><span className="color-copy">Accent / highlight</span></div></div>
          <div className="inspector-section"><div className="section-heading"><span>Local media</span><span className="section-number">04</span></div><label className="upload-drop"><ImageIcon size={16} /><span><strong>Drop an image</strong><small>Local only · never uploaded</small></span><input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) updateProject({ imageUrl: URL.createObjectURL(file) }); }} /></label></div>
          <div className="inspector-footer"><button className="primary-button" onClick={exportPng}><Download size={15} /> Export PNG</button><button className="secondary-button" onClick={() => setMobilePanel("templates")}><Grid2X2 size={15} /> Browse templates</button></div>
        </aside>
      </main>

      <div className="bottom-dock"><div className="dock-left"><button className="dock-button active"><Layers3 size={15} /> <span>Editor</span></button><button className="dock-button" onClick={() => navigate("/tools/text-lab")}><WandSparkles size={15} /> <span>TextLab</span></button><button className="dock-button" onClick={() => navigate("/tools/chat-lab")}><MoreHorizontal size={15} /> <span>ChatLab</span></button><button className="dock-button" onClick={() => navigate("/tools/notification-lab")}><Sparkles size={15} /> <span>NotificationLab</span></button></div><div className="dock-right"><button className="dock-icon" title="Undo" onClick={undo} disabled={!history.length}><Undo2 size={15} /></button><button className="dock-icon" title="Redo" onClick={redo} disabled={!future.length}><Redo2 size={15} /></button><span className="dock-divider" /><button className="dock-button" onClick={() => importRef.current?.click()}><Upload size={14} /> <span>Import</span></button><button className="dock-button" onClick={exportProject}><ArrowDownToLine size={14} /> <span>Project JSON</span></button><input ref={importRef} type="file" accept="application/json,.wellmotion.json" hidden onChange={importProject} /></div></div>

      {showCommand && <div className="command-overlay" onClick={() => setShowCommand(false)}><div className="command-modal" onClick={(event) => event.stopPropagation()}><div className="command-search"><Search size={16} /><input autoFocus placeholder="Search actions, templates, tools..." onKeyDown={(event) => { if (event.key === "Escape") setShowCommand(false); }} /><kbd>ESC</kbd></div><div className="command-group"><span className="command-label">Actions</span><button onClick={() => { exportPng(); setShowCommand(false); }}><Download size={15} /> Export current frame <kbd>⌘ S</kbd></button><button onClick={() => { reset(); setShowCommand(false); }}><RotateCcw size={15} /> Reset project</button><button onClick={() => { randomize(); setShowCommand(false); }}><Shuffle size={15} /> Randomize template</button><button onClick={() => { setMode("studio"); setShowCommand(false); }}><Film size={15} /> Open Studio mode</button></div><div className="command-group"><span className="command-label">Tools</span><button onClick={() => { navigate("/tools/text-lab"); setShowCommand(false); }}><WandSparkles size={15} /> TextLab <ArrowUpRight size={13} /></button><button onClick={() => { navigate("/tools/background-lab"); setShowCommand(false); }}><Sparkles size={15} /> BackgroundLab <ArrowUpRight size={13} /></button></div></div></div>}
    </div>
  );
}

export default Home;
