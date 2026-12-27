import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { SectionListing } from "@/components/site/listing";
import { seo } from "@/lib/pages";

export const metadata: Metadata = seo("/components");

export default function ComponentsPage() {
  return <><JsonLd path="/components" /><SectionListing owner="components" /></>;
}
