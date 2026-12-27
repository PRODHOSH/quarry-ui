import type { Metadata } from "next";
import localFont from "next/font/local";

const rammetto = localFont({ src: "../../fonts/RammettoOne.woff2", weight: "400", variable: "--font-rammetto" });
const albert = localFont({ src: "../../fonts/AlbertSans.woff2", weight: "100 900", variable: "--font-albert" });

export const metadata: Metadata = {
  title: "Field Day Flowers, cut at six and yours by noon",
  description: "Flowers from our own field, cut the morning you get them. Build a bunch stem by stem, or have one every Friday.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${rammetto.variable} ${albert.variable}`}>{children}</div>;
}
