import type { Metadata } from "next";
import { SectionListing } from "@/components/site/listing";

export const metadata: Metadata = { title: "Templates", description: "Whole Next.js websites and apps you can install, restyle and ship.", alternates: { canonical: "/templates" } };

export default function TemplatesPage() {
  return <SectionListing owner="templates" />;
}
