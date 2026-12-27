import type { Metadata } from "next";
import localFont from "next/font/local";

const climate = localFont({ src: "../../fonts/ClimateCrisis.woff2", weight: "400", variable: "--font-climate" });
const gabarito = localFont({ src: "../../fonts/Gabarito.woff2", weight: "400 900", variable: "--font-gabarito" });

export const metadata: Metadata = {
  title: "Nila Raman, I make things that beep",
  description: "A student portfolio on a laptop full of stickers. Watch it open, meet three projects, then move the stickers around.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${climate.variable} ${gabarito.variable}`}>{children}</div>;
}
