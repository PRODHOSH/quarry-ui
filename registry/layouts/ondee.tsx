import type { Metadata } from "next";
import { Caprasimo, Mulish } from "next/font/google";

const caprasimo = Caprasimo({ subsets: ["latin"], weight: "400", variable: "--font-caprasimo" });
const mulish = Mulish({ subsets: ["latin"], variable: "--font-mulish" });

export const metadata: Metadata = {
  title: "Ondée, a salon for hair that moves",
  description: "Cuts, colour and curls by five stylists who take their time. Prices by length, booking by the chair.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${caprasimo.variable} ${mulish.variable}`}>{children}</div>;
}
