import type { Metadata } from "next";
import { ItemView } from "@/components/site/item-view";
import { KindListing, kindOfSlug, slugsOf } from "@/components/site/listing";
import { getItem } from "@/lib/registry";

type Props = { params: Promise<{ slug: string }> };

/** Kinds such as /components/footers and single items share this route. */
export const dynamicParams = false;
export const generateStaticParams = () => slugsOf("components");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = kindOfSlug("components", slug), item = getItem(slug);
  const title = page?.title ?? item?.title, description = page?.text ?? item?.description;
  return { title, description, alternates: { canonical: `/components/${slug}` } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const kind = kindOfSlug("components", slug);
  return kind ? <KindListing owner="components" kind={kind} /> : <ItemView slug={slug} kind="components" />;
}
