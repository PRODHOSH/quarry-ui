import type { Metadata } from "next";
import localFont from "next/font/local";

const bagel = localFont({ src: "../../fonts/BagelFatOne.woff2", weight: "400", variable: "--font-bagel" });
const onest = localFont({ src: "../../fonts/Onest.woff2", weight: "100 900", variable: "--font-onest" });

export const metadata: Metadata = {
  title: "Tickle, soda with too many bubbles",
  description: "Pressed fruit, spring water and a silly amount of bubbles. Blood orange, lime and sour cherry, by the case.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${bagel.variable} ${onest.variable}`}>{children}</div>;
}
