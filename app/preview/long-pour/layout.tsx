import type { Metadata } from "next";
import localFont from "next/font/local";

const ultra = localFont({ src: "../../fonts/Ultra.woff2", weight: "400", variable: "--font-ultra" });
const bricolage = localFont({ src: "../../fonts/BricolageGrotesque.woff2", weight: "200 800", variable: "--font-bricolage" });

export const metadata: Metadata = {
  title: "Long Pour, four minutes and no rush",
  description: "A café where scrolling pours the milk. Watch a leaf form in the cup, then pour your own.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${ultra.variable} ${bricolage.variable}`}>{children}</div>;
}
