import type { Metadata } from "next";
import { Jost, Rozha_One } from "next/font/google";

const rozha = Rozha_One({ subsets: ["latin"], weight: "400", variable: "--font-rozha" });
const jost = Jost({ subsets: ["latin"], variable: "--font-jost" });

export const metadata: Metadata = {
  title: "Corvelle, the night train to the sea",
  description: "One sleeper train a night between Zürich and Trieste. Dinner, a real bed, and the Adriatic for breakfast.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${rozha.variable} ${jost.variable}`}>{children}</div>;
}
