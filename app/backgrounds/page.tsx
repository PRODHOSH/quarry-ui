import type { Metadata } from "next";
import { SectionListing } from "@/components/site/listing";

export const metadata: Metadata = { title: "Backgrounds", description: "Living backgrounds for a hero or a whole page, each in one file you own.", alternates: { canonical: "/backgrounds" } };

export default function BackgroundsPage() {
  return <SectionListing owner="backgrounds" />;
}
