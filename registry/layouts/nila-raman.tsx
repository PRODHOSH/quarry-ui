import type { Metadata } from "next";
import { Climate_Crisis, Gabarito } from "next/font/google";

const climate = Climate_Crisis({ subsets: ["latin"], axes: ["YEAR"], variable: "--font-climate" });
const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });

export const metadata: Metadata = {
  title: "Nila Raman, I make things that beep",
  description: "A student portfolio on a laptop full of stickers. Watch it open, meet three projects, then move the stickers around.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${climate.variable} ${gabarito.variable}`}>{children}</div>;
}
