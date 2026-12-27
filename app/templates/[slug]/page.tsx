import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { ItemView } from "@/components/site/item-view";
import { KindListing, kindOfSlug, slugsOf } from "@/components/site/listing";
import { seo } from "@/lib/pages";

type Props = { params: Promise<{ slug: string }> };

/** Kinds such as /templates/apps and single items share this route. */
export const dynamicParams = false;
export const generateStaticParams = () => slugsOf("templates");

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => seo(`/templates/${(await params).slug}`);

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const kind = kindOfSlug("templates", slug);
  return <><JsonLd path={`/templates/${slug}`} />{kind ? <KindListing owner="templates" kind={kind} /> : <ItemView slug={slug} kind="templates" />}</>;
}
