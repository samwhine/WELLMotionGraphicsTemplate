import { ratioOf } from "@/engine/schema";
import { RATIOS, type Params, type TemplateDef } from "@/engine/types";
import { TEMPLATES, listCategories } from "@/templates/registry";

/** Ratio used for a template's card/preview, respecting restricted ratios (e.g. carousel feed). */
export function templateRatio(tpl: TemplateDef, params?: Params): string {
  const raw = params ? ratioOf(params) : ratioOf(tpl.defaults);
  if (tpl.ratios && tpl.ratios.length > 0) {
    return tpl.ratios.includes(raw) ? raw : tpl.ratios[0];
  }
  return raw in RATIOS ? raw : "16:9";
}

export function templateDimensions(tpl: TemplateDef, params?: Params): { w: number; h: number; ratio: string } {
  const ratio = templateRatio(tpl, params);
  const dims = RATIOS[ratio] ?? RATIOS["16:9"];
  return { w: dims.w, h: dims.h, ratio };
}

export interface TemplateGroup {
  category: string;
  label: string;
  count: number;
  items: TemplateDef[];
}

export function templateGroups(): TemplateGroup[] {
  return listCategories().map((c) => {
    const items = TEMPLATES.filter((t) => t.category === c.id);
    return { category: c.id, label: c.label, count: items.length, items };
  });
}

export function templateMatches(tpl: TemplateDef, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    tpl.id.toLowerCase().includes(q) ||
    tpl.name.toLowerCase().includes(q) ||
    tpl.categoryLabel.toLowerCase().includes(q) ||
    tpl.description.toLowerCase().includes(q)
  );
}

/** Formats a duration for compact labels. */
export function durationLabel(seconds: number): string {
  return `${seconds.toFixed(1).replace(/\.0$/, "")} dtk`;
}
