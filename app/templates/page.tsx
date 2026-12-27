import { Suspense } from "react";
import type { Metadata } from "next";
import { TemplatesBrowser } from "@/components/site/templates-browser";
import { PageHeader } from "@/components/site/page-header";
import { getGroups } from "@/lib/registry";

export const metadata: Metadata = { title: "Templates", description: "Whole Next.js apps you can install, restyle and ship." };

export default function TemplatesPage() {
  const items = getGroups().find((g) => g.id === "templates")?.items ?? [];
  // The scroll websites lead, the apps follow.
  const film = (i: (typeof items)[number]) => (i.meta.tags?.includes("Landing page") ? 0 : 1);
  const templates = [...items].sort((a, b) => film(a) - film(b)).map((i) => ({
    name: i.name,
    title: i.title,
    description: i.description,
    preview: i.meta.preview ?? "",
    tags: i.meta.tags ?? [],
    routes: i.meta.routes?.length ?? 1,
  }));
  return (
    <>
      <PageHeader title="Templates" text="Whole websites and apps. Install one, change the words and pictures, and put it online." />
      <Suspense fallback={null}>
        <TemplatesBrowser templates={templates} />
      </Suspense>
    </>
  );
}
