import type { Metadata } from "next";
import { Aref_Ruqaa, Figtree } from "next/font/google";

const aref = Aref_Ruqaa({ subsets: ["latin"], weight: "400", variable: "--font-aref" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "The Long Dusk, nine rooms by the sea",
  description: "A small lime-washed hotel with its feet in the water. Scroll from dawn until the lamps come on.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${aref.variable} ${figtree.variable}`}>{children}</div>;
}
