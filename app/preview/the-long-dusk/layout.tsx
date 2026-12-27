import type { Metadata } from "next";
import localFont from "next/font/local";

const aref = localFont({ src: "../../fonts/ArefRuqaa.woff2", weight: "400", variable: "--font-aref" });
const figtree = localFont({ src: "../../fonts/Figtree.woff2", weight: "300 900", variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "The Long Dusk, nine rooms by the sea",
  description: "A small lime-washed hotel with its feet in the water. Scroll from dawn until the lamps come on.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${aref.variable} ${figtree.variable}`}>{children}</div>;
}
