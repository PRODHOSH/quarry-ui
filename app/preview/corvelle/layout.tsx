import type { Metadata } from "next";
import localFont from "next/font/local";

const rozha = localFont({ src: "../../fonts/RozhaOne.woff2", weight: "400", variable: "--font-rozha" });
const jost = localFont({ src: "../../fonts/Jost.woff2", weight: "100 900", variable: "--font-jost" });

export const metadata: Metadata = {
  title: "Corvelle, the night train to the sea",
  description: "One sleeper train a night between Zürich and Trieste. Dinner, a real bed, and the Adriatic for breakfast.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${rozha.variable} ${jost.variable}`}>{children}</div>;
}
