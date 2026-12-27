import type { Metadata } from "next";
import { HomeDashboard } from "@/components/home/dashboard";
import { JsonLd } from "@/components/site/json-ld";
import { seo } from "@/lib/pages";

export const metadata: Metadata = seo("/");

export default function Home() {
  return <><JsonLd path="/" /><HomeDashboard /></>;
}
