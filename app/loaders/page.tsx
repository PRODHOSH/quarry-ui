import type { Metadata } from "next";
import { SectionListing } from "@/components/site/listing";

export const metadata: Metadata = { title: "Loaders", description: "Small loading motions in one file each, in your own text colour.", alternates: { canonical: "/loaders" } };

export default function LoadersPage() {
  return <SectionListing owner="loaders" />;
}
