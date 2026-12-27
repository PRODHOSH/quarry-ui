import type { Metadata } from "next";
import { Jost, Viaoda_Libre } from "next/font/google";

const viaoda = Viaoda_Libre({ subsets: ["latin"], weight: "400", variable: "--font-viaoda" });
const jost = Jost({ subsets: ["latin"], variable: "--font-jost" });

export const metadata: Metadata = {
  title: "Oyane, five pieces cut from one cloth",
  description: "A small fashion house that wastes almost nothing. Watch the silk being cut, then find your size.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${viaoda.variable} ${jost.variable}`}>{children}</div>;
}
