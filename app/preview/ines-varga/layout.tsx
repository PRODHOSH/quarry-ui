import type { Metadata } from "next";
import localFont from "next/font/local";

const special = localFont({ src: "../../fonts/SpecialGothicExpandedOne.woff2", weight: "400", variable: "--font-special" });
const sometype = localFont({ src: "../../fonts/SometypeMono.woff2", weight: "400 700", variable: "--font-sometype" });

export const metadata: Metadata = {
  title: "Ines Varga, night photographer",
  description: "Documentary photographs of people who work while everyone else sleeps, shot on film and printed by hand.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${special.variable} ${sometype.variable}`}>{children}</div>;
}
