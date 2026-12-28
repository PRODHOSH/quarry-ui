import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewStage } from "@/components/site/view-stage";
import { getItem, getItems, ownerOf } from "@/lib/registry";

type Props = { params: Promise<{ name: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getItems().filter((i) => ownerOf(i) !== "templates").map((i) => ({ name: i.name }));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: getItem((await params).name)?.title, robots: { index: false } });

/** One item and nothing else. The phone in a preview shows this page, and so does "Open full page". */
export default async function Page({ params }: Props) {
  const item = getItem((await params).name);
  if (!item || ownerOf(item) === "templates") notFound();
  return <ViewStage name={item.name} stage={item.meta.stage} theme={item.meta.theme} cover={ownerOf(item) === "backgrounds"} />;
}
