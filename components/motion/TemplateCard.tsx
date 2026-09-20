"use client";

import Link from "next/link";
import { ArrowUpRight, Clock3, Layers3 } from "lucide-react";
import { MotionTemplate } from "@/lib/motion/registry";
import { LiquidGlass } from "@/components/glass/LiquidGlass";
import { TemplateThumbnail } from "@/components/motion/TemplateThumbnail";

const CATEGORY_LABEL: Record<string, string> = { text: "Type", editorial: "Editorial", social: "Social UI", icons: "UI", callouts: "Callouts", shapes: "Shapes", transitions: "Transitions", effects: "Effects", backgrounds: "Backgrounds", data: "Data UI", audio: "Audio Motion", logo: "Logo" };
const ACCENTS: Record<string, string> = { text: "#ff9fc8", editorial: "#f4c46d", social: "#8be5cb", icons: "#9dbfff", callouts: "#c2a7ff", shapes: "#ffb88f", transitions: "#94b9ff", effects: "#d5a7ff", backgrounds: "#8fd9ff", data: "#a5e6bd", audio: "#f6d089", logo: "#b9b8ff" };

export function TemplateCard({ template }: { template: MotionTemplate }) {
  const accent = ACCENTS[template.category] ?? "#9dbfff";
  return <Link href={`/motion/${template.id}`} className="group block"><LiquidGlass level="subtle" interactive className="overflow-hidden p-0"><div className="relative aspect-[1.18] overflow-hidden border-b border-white/[0.08] bg-[#121722]"><div className="absolute inset-0 opacity-20" style={{ background: `radial-gradient(circle at 75% 25%, ${accent}, transparent 34%), radial-gradient(circle at 20% 80%, ${accent}, transparent 28%)` }} /><TemplateThumbnail template={template} /><div className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/20 px-2.5 py-1 text-[10px] uppercase tracking-[.14em] text-white/65 backdrop-blur-xl">{CATEGORY_LABEL[template.category]}</div><div className="absolute right-4 top-4 flex items-center gap-1 rounded-full border border-white/15 bg-black/20 px-2.5 py-1 text-[10px] text-white/65 backdrop-blur-xl"><Clock3 className="h-3 w-3" /> 5s+</div><div className="absolute bottom-4 right-4 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white opacity-0 backdrop-blur-xl transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"><ArrowUpRight className="h-4 w-4" /></div></div><div className="flex flex-col gap-3 p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="text-[15px] font-medium tracking-[-.01em] text-white">{template.name}</h3><p className="mt-1 line-clamp-2 text-xs leading-5 text-white/45">{template.description}</p></div><Layers3 className="mt-0.5 h-4 w-4 shrink-0 text-white/25" /></div><div className="flex flex-wrap gap-1.5">{template.tags.slice(0, 3).map((tag) => <span key={tag} className="rounded-full bg-white/[.05] px-2 py-1 text-[10px] text-white/40">{tag}</span>)}</div></div></LiquidGlass></Link>;
}
