"use client";

import { useEffect } from "react";
import { EditorView } from "@/components/EditorView";
import { TemplateGallery } from "@/components/TemplateGallery";
import { Toast } from "@/components/Toast";
import { getTemplate } from "@/templates/registry";
import { useEditorStore } from "@/state/editorStore";

export default function HomePage() {
  const templateId = useEditorStore((s) => s.templateId);

  // Deep link from a shared URL (?template=id); state otherwise lives only in memory.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("template");
    if (id && getTemplate(id) && useEditorStore.getState().templateId !== id) {
      useEditorStore.getState().open(id);
    }
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (templateId) url.searchParams.set("template", templateId);
    else url.searchParams.delete("template");
    window.history.replaceState(null, "", url.toString());
  }, [templateId]);

  return (
    <>
      {templateId ? <EditorView /> : <TemplateGallery />}
      <Toast />
    </>
  );
}
