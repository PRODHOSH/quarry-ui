import type { Metadata } from "next";
import localFont from "next/font/local";

const fascinate = localFont({ src: "../../fonts/Fascinate.woff2", weight: "400", variable: "--font-fascinate" });
const rethink = localFont({ src: "../../fonts/RethinkSans.woff2", weight: "400 800", variable: "--font-rethink" });

export const metadata: Metadata = {
  title: "Halfpast, doors at half past six",
  description: "An event company told by the clock. Watch an empty field become a party, then build your own night.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${fascinate.variable} ${rethink.variable}`}>{children}</div>;
}
