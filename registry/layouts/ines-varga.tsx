import type { Metadata } from "next";
import { Sometype_Mono, Special_Gothic_Expanded_One } from "next/font/google";

const special = Special_Gothic_Expanded_One({ subsets: ["latin"], weight: "400", variable: "--font-special" });
const sometype = Sometype_Mono({ subsets: ["latin"], variable: "--font-sometype" });

export const metadata: Metadata = {
  title: "Ines Varga, night photographer",
  description: "Documentary photographs of people who work while everyone else sleeps, shot on film and printed by hand.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${special.variable} ${sometype.variable}`}>{children}</div>;
}
