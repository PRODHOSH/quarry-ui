import type { Metadata } from "next";
import localFont from "next/font/local";

const viaoda = localFont({ src: "../../fonts/ViaodaLibre.woff2", weight: "400", variable: "--font-viaoda" });
const jost = localFont({ src: "../../fonts/Jost.woff2", weight: "100 900", variable: "--font-jost" });

export const metadata: Metadata = {
  title: "Oyane, five pieces cut from one cloth",
  description: "A small fashion house that wastes almost nothing. Watch the silk being cut, then find your size.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${viaoda.variable} ${jost.variable}`}>{children}</div>;
}
