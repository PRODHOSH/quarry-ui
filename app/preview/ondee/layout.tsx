import type { Metadata } from "next";
import localFont from "next/font/local";

const caprasimo = localFont({ src: "../../fonts/Caprasimo.woff2", weight: "400", variable: "--font-caprasimo" });
const mulish = localFont({ src: "../../fonts/Mulish.woff2", weight: "200 1000", variable: "--font-mulish" });

export const metadata: Metadata = {
  title: "Ondée, a salon for hair that moves",
  description: "Cuts, colour and curls by five stylists who take their time. Prices by length, booking by the chair.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${caprasimo.variable} ${mulish.variable}`}>{children}</div>;
}
