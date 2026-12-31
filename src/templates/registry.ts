import type { TemplateDef } from "../engine/types";
import { chatTemplates } from "./chat";
import { notificationTemplates } from "./notification";
import { textSocialTemplates } from "./text-social";
import { collageTemplates } from "./collage";
import { chartTemplates } from "./chart";
import { mockupTemplates } from "./mockup";
import { titleTemplates } from "./title";
import { tutorialTemplates } from "./tutorial";
import { backgroundTemplates } from "./background";
import { socialTemplates } from "./social";

export interface CategoryInfo {
  id: string;
  label: string;
}

const ALL: TemplateDef[] = [
  ...chatTemplates,
  ...notificationTemplates,
  ...textSocialTemplates,
  ...collageTemplates,
  ...chartTemplates,
  ...mockupTemplates,
  ...titleTemplates,
  ...tutorialTemplates,
  ...backgroundTemplates,
  ...socialTemplates,
];

export const TEMPLATES: TemplateDef[] = ALL;

export const TEMPLATE_BY_ID: Map<string, TemplateDef> = new Map(ALL.map((t) => [t.id, t]));

export function getTemplate(id: string): TemplateDef | undefined {
  return TEMPLATE_BY_ID.get(id);
}

/** Canonical static route for a template (always with trailing slash, matching `trailingSlash: true`). */
export function templatePath(id: string): string {
  return `/template/${encodeURIComponent(id)}/`;
}

/** Extracts a valid template id from a `/template/<id>/` pathname, or null for any other path. */
export function templateIdFromPath(pathname: string): string | null {
  const match = /^\/template\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  try {
    const id = decodeURIComponent(match[1]);
    return getTemplate(id) ? id : null;
  } catch {
    return null;
  }
}

export function listCategories(): CategoryInfo[] {
  const seen = new Map<string, string>();
  for (const t of ALL) if (!seen.has(t.category)) seen.set(t.category, t.categoryLabel);
  return Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
}

export function validateRegistry(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const t of ALL) {
    if (ids.has(t.id)) errors.push(`Duplicate template id: ${t.id}`);
    ids.add(t.id);
    if (!t.schema.some((f) => f.key === "duration")) errors.push(`${t.id}: missing duration field`);
    for (const f of t.schema) {
      if (f.type !== "effects" && !(f.key in t.defaults) && f.key !== "color") {
        errors.push(`${t.id}: schema key "${f.key}" has no default`);
      }
    }
  }
  return errors;
}
