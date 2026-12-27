import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { SectionListing } from "@/components/site/listing";
import { seo } from "@/lib/pages";

export const metadata: Metadata = seo("/templates");

export default function TemplatesPage() {
  return <><JsonLd path="/templates" /><SectionListing owner="templates" /></>;
}
