import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { ItemView } from "@/components/site/item-view";
import { KindListing, kindOfSlug, slugsOf } from "@/components/site/listing";
import { seo } from "@/lib/pages";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => slugsOf("loaders");

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => seo(`/loaders/${(await params).slug}`);

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const kind = kindOfSlug("loaders", slug);
  return <><JsonLd path={`/loaders/${slug}`} />{kind ? <KindListing owner="loaders" kind={kind} /> : <ItemView slug={slug} kind="loaders" />}</>;
}
