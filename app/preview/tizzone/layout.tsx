import type { Metadata } from "next";
import localFont from "next/font/local";

const shrikhand = localFont({ src: "../../fonts/Shrikhand.woff2", weight: "400", variable: "--font-shrikhand" });
const rethink = localFont({ src: "../../fonts/RethinkSans.woff2", weight: "400 800", variable: "--font-rethink" });

export const metadata: Metadata = {
  title: "Tizzone, wood-fired pizza and Sunday cooking",
  description: "A neighbourhood pizzeria with one oven, seven plates worth crossing town for, and a table by the window.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${shrikhand.variable} ${rethink.variable}`}>{children}</div>;
}
