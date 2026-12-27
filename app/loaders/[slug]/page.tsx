import type { Metadata } from "next";
import { ItemView } from "@/components/site/item-view";
import { KindListing, kindOfSlug, slugsOf } from "@/components/site/listing";
import { getItem } from "@/lib/registry";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => slugsOf("loaders");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = kindOfSlug("loaders", slug), item = getItem(slug);
  const title = page?.title ?? item?.title, description = page?.text ?? item?.description;
  return { title, description, alternates: { canonical: `/loaders/${slug}` } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const kind = kindOfSlug("loaders", slug);
  return kind ? <KindListing owner="loaders" kind={kind} /> : <ItemView slug={slug} kind="loaders" />;
}
