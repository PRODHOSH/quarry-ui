import type { Metadata } from "next";
import { Bagel_Fat_One, Onest } from "next/font/google";

const bagel = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-bagel" });
const onest = Onest({ subsets: ["latin"], variable: "--font-onest" });

export const metadata: Metadata = {
  title: "Tickle, soda with too many bubbles",
  description: "Pressed fruit, spring water and a silly amount of bubbles. Blood orange, lime and sour cherry, by the case.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${bagel.variable} ${onest.variable}`}>{children}</div>;
}
