import type { Metadata } from "next";
import localFont from "next/font/local";

const anybody = localFont({ src: "../../fonts/Anybody.woff2", weight: "100 900", variable: "--font-anybody", declarations: [{ prop: "font-stretch", value: "50% 150%" }] });
const hanken = localFont({ src: "../../fonts/HankenGrotesk.woff2", weight: "100 900", variable: "--font-hanken" });

export const metadata: Metadata = {
  title: "Grunthaus, a barbell gym for ordinary people",
  description: "Small barbell classes with real coaching. Start with the empty bar and see how heavy it gets.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${anybody.variable} ${hanken.variable}`}>{children}</div>;
}
