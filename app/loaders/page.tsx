import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { SectionListing } from "@/components/site/listing";
import { seo } from "@/lib/pages";

export const metadata: Metadata = seo("/loaders");

export default function LoadersPage() {
  return <><JsonLd path="/loaders" /><SectionListing owner="loaders" /></>;
}
