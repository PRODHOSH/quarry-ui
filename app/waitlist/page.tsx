import type { Metadata } from "next";
import { ComingSoon } from "@/components/landing/coming-soon";

export const metadata: Metadata = { title: "Quarry Pro waitlist" };

export default function WaitlistPage() {
  return <ComingSoon />;
}
