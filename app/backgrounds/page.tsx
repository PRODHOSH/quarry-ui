import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { SectionListing } from "@/components/site/listing";
import { seo } from "@/lib/pages";

export const metadata: Metadata = seo("/backgrounds");

export default function BackgroundsPage() {
  return <><JsonLd path="/backgrounds" /><SectionListing owner="backgrounds" /></>;
}
