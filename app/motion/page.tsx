"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { registerAllTemplates } from "@/templates";
import { filterTemplates, listTemplates, searchTemplates, TemplateCategory } from "@/lib/motion/registry";
import { TemplateCard } from "@/components/motion/TemplateCard";
import { GlassInput } from "@/components/glass/GlassInput";
import { GlassTabs, GlassTabsList, GlassTabsTrigger } from "@/components/glass/GlassTabs";
import { LiquidGlass } from "@/components/glass/LiquidGlass";

registerAllTemplates();

const CATEGORIES: (TemplateCategory | "All")[] = ["All", "backgrounds", "effects", "text", "social", "editorial", "icons", "callouts", "shapes", "transitions", "data", "logo"];
const CATEGORY_LABEL: Record<string, string> = { All: "All motion", text: "Kinetic type", social: "Social UI", editorial: "Editorial", icons: "Icons", callouts: "Callouts", shapes: "Shapes", transitions: "Transitions", effects: "Effects", backgrounds: "Motion backgrounds", data: "Data UI", logo: "Logo" };

export default function MotionBrowserPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<TemplateCategory | "All">("All");
  const [style, setStyle] = useState<"All" | "Minimal" | "Cinematic" | "Editorial" | "Digital">("All");
  const all = listTemplates();
  const results = useMemo(() => filterTemplates(query ? searchTemplates(query) : all, { category, style: style === "All" ? undefined : style }), [all, category, query, style]);
  const featured = all.slice(0, 3);
  const backgroundCollection = all.filter((template) => template.category === "backgrounds" || template.category === "effects").slice(0, 6);
  return <div className="flex flex-col gap-12 pb-16">
    <section className="relative overflow-hidden rounded-[30px] border border-white/[0.10] bg-[#111620] px-6 py-10 sm:px-10"><div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-blue-400/10 blur-[90px]" /><div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end"><div><div className="mb-4 flex items-center gap-2 text-xs uppercase tracking-[.2em] text-blue-200/70"><Sparkles className="h-4 w-4" /> Motion template library</div><h1 className="max-w-3xl text-4xl font-semibold tracking-[-.05em] text-white sm:text-6xl">A better starting point<br /><span className="text-white/45">for every animation.</span></h1><p className="mt-5 max-w-xl text-sm leading-7 text-white/50 sm:text-base">Browse polished, editable compositions for type, social UI, Liquid Glass, editorial systems, effects, backgrounds, and more. Every template starts at 5 seconds.</p></div><Link href="/studio" className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#10131c]">Open Studio <ArrowUpRight className="h-4 w-4" /></Link></div></section>
    <section className="flex flex-col gap-5"><div className="flex items-end justify-between"><div><div className="text-xs uppercase tracking-[.2em] text-white/30">Featured collection</div><h2 className="mt-2 text-2xl font-medium tracking-[-.04em] text-white">Start with something beautiful.</h2></div><span className="text-xs text-white/35">{all.length} templates</span></div><div className="grid gap-4 md:grid-cols-3">{featured.map((template) => <TemplateCard key={template.id} template={template} />)}</div></section>
    <section className="flex flex-col gap-5"><div className="flex items-end justify-between"><div><div className="text-xs uppercase tracking-[.2em] text-blue-200/60">Generative motion backgrounds</div><h2 className="mt-2 text-2xl font-medium tracking-[-.04em] text-white">Give the frame a pulse.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/45">Loopable auroras, mesh gradients, star fields, particles, grids, smoke, light rays, and abstract systems designed to make edits feel expensive.</p></div><button onClick={() => setCategory("backgrounds")} className="hidden items-center gap-1 text-sm text-blue-200 hover:text-white sm:flex">See all backgrounds <ArrowUpRight className="h-4 w-4" /></button></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{backgroundCollection.map((template) => <TemplateCard key={template.id} template={template} />)}</div></section>
    <section id="collections" className="scroll-mt-24"><LiquidGlass level="subtle" className="flex flex-col gap-4 p-4"><div className="flex flex-col gap-3 lg:flex-row lg:items-center"><div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" /><GlassInput placeholder="Search templates, effects, UI…" className="border-white/10 bg-white/[.04] pl-9 text-white" value={query} onChange={(e) => setQuery(e.target.value)} /></div><div className="flex items-center gap-2 text-xs text-white/40"><SlidersHorizontal className="h-4 w-4" /><select value={style} onChange={(e) => setStyle(e.target.value as typeof style)} className="rounded-lg border border-white/10 bg-white/[.05] px-3 py-2 text-xs text-white/70"><option value="All">All styles</option><option value="Minimal">Minimal</option><option value="Cinematic">Cinematic</option><option value="Editorial">Editorial</option><option value="Digital">Digital</option></select></div></div><GlassTabs value={category} onValueChange={(value) => setCategory(value as TemplateCategory | "All")}><GlassTabsList className="flex-wrap gap-1 bg-transparent">{CATEGORIES.map((item) => <GlassTabsTrigger key={item} value={item} className="rounded-full px-3 py-1.5 text-xs data-[state=active]:bg-white data-[state=active]:text-black">{CATEGORY_LABEL[item]}</GlassTabsTrigger>)}</GlassTabsList></GlassTabs></LiquidGlass></section>
    {results.length === 0 ? <div className="rounded-2xl border border-white/10 bg-white/[.03] p-12 text-center text-sm text-white/45">No templates match that search.</div> : <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{results.map((template) => <TemplateCard key={template.id} template={template} />)}</section>}
  </div>;
}
