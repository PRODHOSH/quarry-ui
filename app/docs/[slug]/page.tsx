import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocView } from "@/components/docs/doc-view";
import { JsonLd } from "@/components/site/json-ld";
import { getDoc, getDocs } from "@/lib/docs";
import { seo } from "@/lib/pages";

export const dynamicParams = false;
export function generateStaticParams() {
  return getDocs().map((d) => ({ slug: d.slug }));
}

export const generateMetadata = async ({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> => seo(`/docs/${(await params).slug}`);

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = getDoc(slug);
  if (!doc) notFound();
  return <><JsonLd path={`/docs/${slug}`} /><DocView doc={doc} /></>;
}
