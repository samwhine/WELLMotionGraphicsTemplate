"use client";

import { useEffect, useState } from "react";
import { NAVIGATE_EVENT } from "@/lib/navigation";
import { getTemplate, templateIdFromPath, templatePath } from "@/templates/registry";
import { useEditorStore } from "@/state/editorStore";
import { EditorView } from "./EditorView";
import { TemplateGallery } from "./TemplateGallery";
import { Toast } from "./Toast";

/**
 * Single client shell shared by `/` and `/template/[id]/`.
 * URL is the source of truth: popstate and legacy `?template=` links sync the editor store.
 */
export function AppShell({ initialTemplateId }: { initialTemplateId: string | null }) {
  const templateId = useEditorStore((s) => s.templateId);
  const [routeId, setRouteId] = useState<string | null>(initialTemplateId);

  useEffect(() => {
    const syncFromLocation = () => {
      const id = templateIdFromPath(window.location.pathname);
      setRouteId(id);
      const state = useEditorStore.getState();
      if (id) {
        if (state.templateId !== id) state.open(id);
      } else if (state.templateId !== null) {
        state.close();
      }
    };

    // Old shared URLs: /?template=<id> → replace to /template/<id>/ without adding history.
    const url = new URL(window.location.href);
    const legacy = url.searchParams.get("template");
    if (legacy !== null && templateIdFromPath(window.location.pathname) === null) {
      const tpl = getTemplate(legacy);
      url.searchParams.delete("template");
      if (tpl) {
        window.history.replaceState({ wellTemplate: legacy }, "", `${templatePath(legacy)}${url.search}${url.hash}`);
        useEditorStore.getState().open(legacy);
      } else {
        window.history.replaceState({ wellTemplate: null }, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } else if (initialTemplateId && initialTemplateId !== legacy) {
      // Keep the store aligned with the statically rendered route on first load.
      const state = useEditorStore.getState();
      if (state.templateId !== initialTemplateId && getTemplate(initialTemplateId)) state.open(initialTemplateId);
    }
    syncFromLocation();

    window.addEventListener("popstate", syncFromLocation);
    window.addEventListener(NAVIGATE_EVENT, syncFromLocation);
    return () => {
      window.removeEventListener("popstate", syncFromLocation);
      window.removeEventListener(NAVIGATE_EVENT, syncFromLocation);
    };
  }, [initialTemplateId]);

  const pendingRoute = routeId !== null && templateId !== routeId;

  return (
    <>
      {templateId ? <EditorView /> : pendingRoute ? <RouteLoading /> : <TemplateGallery />}
      <Toast />
    </>
  );
}

function RouteLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-label-2" data-testid="route-loading">
      Loading template…
    </div>
  );
}
