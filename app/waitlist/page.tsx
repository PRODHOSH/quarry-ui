import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { seo } from "@/lib/pages";
import { ComingSoon } from "@/components/landing/coming-soon";

export const metadata: Metadata = seo("/waitlist");

export default function WaitlistPage() {
  return <><JsonLd path="/waitlist" /><ComingSoon /></>;
}
