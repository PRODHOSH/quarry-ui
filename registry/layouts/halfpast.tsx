import type { Metadata } from "next";
import { Fascinate, Rethink_Sans } from "next/font/google";

const fascinate = Fascinate({ subsets: ["latin"], weight: "400", variable: "--font-fascinate" });
const rethink = Rethink_Sans({ subsets: ["latin"], variable: "--font-rethink" });

export const metadata: Metadata = {
  title: "Halfpast, doors at half past six",
  description: "An event company told by the clock. Watch an empty field become a party, then build your own night.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${fascinate.variable} ${rethink.variable}`}>{children}</div>;
}
