import type { Metadata } from "next";
import { Caprasimo, Mulish } from "next/font/google";

const display = Caprasimo({ subsets: ["latin"], weight: "400", variable: "--font-display" });
const text = Mulish({ subsets: ["latin"], variable: "--font-text" });

export const metadata: Metadata = { title: "Starter", description: "Replace this with one sentence about the business." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${text.variable}`}>{children}</div>;
}
