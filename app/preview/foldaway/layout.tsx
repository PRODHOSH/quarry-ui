import type { Metadata } from "next";
import localFont from "next/font/local";

const chicle = localFont({ src: "../../fonts/Chicle.woff2", weight: "400", variable: "--font-chicle" });
const figtree = localFont({ src: "../../fonts/Figtree.woff2", weight: "300 900", variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "Foldaway, small trips out of a pop-up book",
  description: "Three trips a year for eight people. Turn the pages of a paper book and pick the place you like.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${chicle.variable} ${figtree.variable}`}>{children}</div>;
}
