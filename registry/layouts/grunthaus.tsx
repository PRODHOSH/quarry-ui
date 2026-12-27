import type { Metadata } from "next";
import { Anybody, Hanken_Grotesk } from "next/font/google";

const anybody = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anybody" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });

export const metadata: Metadata = {
  title: "Grunthaus, a barbell gym for ordinary people",
  description: "Small barbell classes with real coaching. Start with the empty bar and see how heavy it gets.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${anybody.variable} ${hanken.variable}`}>{children}</div>;
}
