import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { ItemView } from "@/components/site/item-view";
import { KindListing, kindOfSlug, slugsOf } from "@/components/site/listing";
import { seo } from "@/lib/pages";

type Props = { params: Promise<{ slug: string }> };

/** Kinds such as /components/footers and single items share this route. */
export const dynamicParams = false;
export const generateStaticParams = () => slugsOf("components");

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => seo(`/components/${(await params).slug}`);

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const kind = kindOfSlug("components", slug);
  return <><JsonLd path={`/components/${slug}`} />{kind ? <KindListing owner="components" kind={kind} /> : <ItemView slug={slug} kind="components" />}</>;
}
