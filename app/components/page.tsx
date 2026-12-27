import type { Metadata } from "next";
import { SectionListing } from "@/components/site/listing";

export const metadata: Metadata = { title: "Components", description: "Heroes, footers, menus, type and 404 pages with real motion, each in one file you own.", alternates: { canonical: "/components" } };

export default function ComponentsPage() {
  return <SectionListing owner="components" />;
}
