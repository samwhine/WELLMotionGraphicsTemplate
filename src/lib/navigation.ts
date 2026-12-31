import type { Params } from "@/engine/types";
import { getTemplate, templatePath } from "@/templates/registry";
import { useEditorStore } from "@/state/editorStore";

/**
 * Opens a template in the editor and pushes its canonical `/template/<id>/` URL.
 * Uses the native History API (supported by the Next.js App Router) so the browser
 * Back button returns to the previous template or gallery entry.
 */
export const NAVIGATE_EVENT = "well:navigate";

/** The gallery lives at `/templates/`; `/` is the landing page. */
export const GALLERY_PATH = "/templates/";

export function openTemplateRoute(id: string, initial?: Params): void {
  const tpl = getTemplate(id);
  if (!tpl) return;
  useEditorStore.getState().open(id, initial);
  if (typeof window === "undefined") return;
  const path = templatePath(id);
  if (window.location.pathname !== path) {
    window.history.pushState({ wellTemplate: id }, "", path);
  }
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

/** Closes the editor and pushes the gallery route so Back returns to the editor. */
export function closeToGalleryRoute(): void {
  useEditorStore.getState().close();
  if (typeof window === "undefined") return;
  if (window.location.pathname !== GALLERY_PATH) {
    window.history.pushState({ wellTemplate: null }, "", GALLERY_PATH);
  }
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}
