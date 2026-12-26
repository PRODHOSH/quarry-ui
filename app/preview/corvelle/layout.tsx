import type { Metadata } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";

const bodoni = Bodoni_Moda({ subsets: ["latin"], variable: "--font-bodoni" });
const jost = Jost({ subsets: ["latin"], variable: "--font-jost" });

export const metadata: Metadata = {
  title: "Corvelle, the night train to the sea",
  description: "One sleeper train a night between Zürich and Trieste. Dinner, a real bed, and the Adriatic for breakfast.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${bodoni.variable} ${jost.variable}`}>{children}</div>;
}
