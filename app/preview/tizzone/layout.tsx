import type { Metadata } from "next";
import { Rethink_Sans, Shrikhand } from "next/font/google";

const shrikhand = Shrikhand({ subsets: ["latin"], weight: "400", variable: "--font-shrikhand" });
const rethink = Rethink_Sans({ subsets: ["latin"], variable: "--font-rethink" });

export const metadata: Metadata = {
  title: "Tizzone, wood-fired pizza and Sunday cooking",
  description: "A neighbourhood pizzeria with one oven, seven plates worth crossing town for, and a table by the window.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${shrikhand.variable} ${rethink.variable}`}>{children}</div>;
}
