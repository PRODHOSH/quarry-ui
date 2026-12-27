import type { Metadata } from "next";
import { Albert_Sans, Rammetto_One } from "next/font/google";

const rammetto = Rammetto_One({ subsets: ["latin"], weight: "400", variable: "--font-rammetto" });
const albert = Albert_Sans({ subsets: ["latin"], variable: "--font-albert" });

export const metadata: Metadata = {
  title: "Field Day Flowers, cut at six and yours by noon",
  description: "Flowers from our own field, cut the morning you get them. Build a bunch stem by stem, or have one every Friday.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${rammetto.variable} ${albert.variable}`}>{children}</div>;
}
