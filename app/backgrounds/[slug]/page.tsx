import type { Metadata } from "next";
import { ItemView } from "@/components/site/item-view";
import { KindListing, kindOfSlug, slugsOf } from "@/components/site/listing";
import { getItem } from "@/lib/registry";

type Props = { params: Promise<{ slug: string }> };

/** Kinds such as /backgrounds/sky and single items share this route. */
export const dynamicParams = false;
export const generateStaticParams = () => slugsOf("backgrounds");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = kindOfSlug("backgrounds", slug), item = getItem(slug);
  const title = page?.title ?? item?.title, description = page?.text ?? item?.description;
  return { title, description, alternates: { canonical: `/backgrounds/${slug}` } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const kind = kindOfSlug("backgrounds", slug);
  return kind ? <KindListing owner="backgrounds" kind={kind} /> : <ItemView slug={slug} kind="backgrounds" />;
}
