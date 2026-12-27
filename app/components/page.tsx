import type { Metadata } from "next";
import { ComponentCard } from "@/components/site/component-card";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { getGroups } from "@/lib/registry";

export const metadata: Metadata = { title: "Components" };

export default function ComponentsPage() {
  const groups = getGroups().filter((g) => g.id === "sections" || g.id === "elements");

  return (
    <>
      <PageHeader title="Components" text="Each one is a single file that reads your theme colours, so it looks at home in your project from the first render." />
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`group-${group.id}`} className="mt-12">
          <GroupHeading id={`group-${group.id}`} title={group.title} text={group.description} aside={group.items.length} />
          <ul className="grid gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
            {group.items.map((item) => (
              <li key={item.name}>
                <ComponentCard name={item.name} title={item.title} stage={item.meta.stage} theme={item.meta.theme} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
