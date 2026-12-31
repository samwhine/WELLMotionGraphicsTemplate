import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Template Gallery | WELL Motion",
  description: "Explore all motion graphics templates: chat, notifications, photo collages, charts, titles, tutorials, and social media.",
};

export default function TemplatesPage() {
  return <AppShell initialTemplateId={null} />;
}
