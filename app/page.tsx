import Link from "next/link";
import { LiquidGlass } from "@/components/glass/LiquidGlass";

const STEPS = [
  { title: "Choose", body: "Browse a deep library of motion templates, sorted by category, style, and format." },
  { title: "Customize", body: "Change text, colors, duration, easing, motion blur, and canvas settings." },
  { title: "Preview", body: "Play every composition with smooth cubic in/out timing before export." },
  { title: "Export", body: "Render a real WebM from your browser with frame-rate and resolution controls." },
];

export default function HomePage() {
  return (
    <div className="flex flex-col gap-20">
      <section className="motion-blur-in flex flex-col items-start gap-6 pt-14">
        <span className="text-sm text-ink-faint">Open source · Samuel Extehines Heydemans · @samwhine</span>
        <h1 className="max-w-3xl text-6xl font-semibold leading-[1.02] tracking-tight text-ink sm:text-7xl">Motion that feels<br />like After Effects.</h1>
        <p className="max-w-2xl text-lg leading-relaxed text-ink-muted">WELL Motion Graphics Template is a browser-first library of reusable motion graphics: Apple-style Liquid Glass, iOS notifications, kinetic type, easing, motion blur, flexible duration, and production-ready export controls.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link href="/motion" className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_1px_2px_rgba(0,0,0,0.3)] transition-colors hover:bg-accent-soft">Browse the template library</Link>
          <Link href="/studio" className="rounded-full border border-line bg-white/[0.05] px-5 py-2.5 text-sm text-ink backdrop-blur-glass transition-colors hover:bg-white/[0.08]">Open Studio</Link>
        </div>
      </section>
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {["Liquid Glass UI", "Cubic motion system", "60fps export controls"].map((title, i) => (
          <LiquidGlass key={title} level="regular" className="motion-smooth p-5">
            <div className="mb-5 text-xs font-mono text-ink-faint">0{i + 1} / SYSTEM</div>
            <div className="text-lg font-medium text-ink">{title}</div>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{i === 0 ? "Frosted panels, rounded corners, depth, highlights, and iOS-style notification moments." : i === 1 ? "Cubic in/out, spring, blur-in, stagger, and smooth reversals instead of rigid movement." : "Choose duration, FPS, canvas format, and resolution before exporting your template."}</p>
          </LiquidGlass>
        ))}
      </section>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, i) => <LiquidGlass key={step.title} level="subtle" className="motion-smooth p-6"><div className="mb-3 text-xs text-ink-faint">{String(i + 1).padStart(2, "0")}</div><div className="mb-1.5 text-base font-medium text-ink">{step.title}</div><p className="text-sm leading-relaxed text-ink-muted">{step.body}</p></LiquidGlass>)}
      </section>
      <section className="flex flex-col gap-2 border-t border-line pt-12 text-sm text-ink-faint"><p>Files are processed locally in your browser whenever possible.</p><p>Free, open source, and built for editors who want flexible templates.</p></section>
    </div>
  );
}
