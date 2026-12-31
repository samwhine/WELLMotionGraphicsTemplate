import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { TEMPLATES, getTemplate } from "@/templates/registry";

export const dynamicParams = false;

export function generateStaticParams(): { id: string }[] {
  return TEMPLATES.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const tpl = getTemplate(id);
  if (!tpl) return { title: "Template tidak ditemukan — WELL Motion" };
  return {
    title: `${tpl.name} — WELL Motion`,
    description: tpl.description,
  };
}

export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getTemplate(id)) notFound();
  return <AppShell initialTemplateId={id} />;
}
