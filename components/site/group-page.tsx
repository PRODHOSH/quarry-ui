import { ComponentCard } from "@/components/site/component-card";
import { PageHeader } from "@/components/site/page-header";
import { getItems, ownerOf, type Owner } from "@/lib/registry";
import { cn } from "@/lib/utils";

const COPY = {
  backgrounds: { title: "Backgrounds", text: "Moving scenes for a hero or a whole page. They answer to the pointer, rest when they are off screen and stay still for people who ask for less motion." },
  loaders: { title: "Loaders", text: "Small loading motions for buttons, lists and whole screens. One file each, in your own text colour." },
};

/** The listing for /backgrounds and /loaders. */
export function GroupPage({ kind }: { kind: Extract<Owner, "backgrounds" | "loaders"> }) {
  const items = getItems().filter((i) => ownerOf(i) === kind);
  return (
    <>
      <PageHeader {...COPY[kind]} />
      <ul className={cn("mt-10 grid gap-x-5 gap-y-6", kind === "loaders" ? "grid-cols-2 md:grid-cols-3 2xl:grid-cols-4" : "sm:grid-cols-2 2xl:grid-cols-3")}>
        {items.map((item) => (
          <li key={item.name}>
            <ComponentCard name={item.name} title={item.title} stage={item.meta.stage} theme={item.meta.theme} base={`/${kind}`} />
          </li>
        ))}
      </ul>
    </>
  );
}
