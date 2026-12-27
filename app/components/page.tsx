import type { Metadata } from "next";
import { ComponentCard } from "@/components/site/component-card";
import { JumpLinks } from "@/components/site/jump-links";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { getPurposes } from "@/lib/registry";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Components" };

export default function ComponentsPage() {
  const groups = getPurposes();

  return (
    <>
      <PageHeader title="Components" text="Each one is a single file that reads your theme colours, so it looks at home in your project from the first render." />
      <JumpLinks label="Kinds of component" groups={groups.map(({ id, title }) => ({ id, title }))} />
      {groups.map((group, g) => (
        <section key={group.id} aria-labelledby={group.id} className={g ? "mt-16" : "mt-10"}>
          <GroupHeading id={group.id} title={group.title} text={group.text} aside={group.items.length} />
          <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-6 xl:grid-cols-3">
            {group.items.map((item, i) => (
              // The page opens on its strongest pieces, a size larger.
              <li key={item.name} className={cn(g === 0 && i === 0 && "col-span-2 xl:row-span-2")}>
                <ComponentCard name={item.name} title={item.title} stage={item.meta.stage} theme={item.meta.theme} tall={g === 0 && i === 0} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
