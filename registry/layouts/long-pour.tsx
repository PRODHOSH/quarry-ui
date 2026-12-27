import type { Metadata } from "next";
import { Bricolage_Grotesque, Ultra } from "next/font/google";

const ultra = Ultra({ subsets: ["latin"], weight: "400", variable: "--font-ultra" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });

export const metadata: Metadata = {
  title: "Long Pour, four minutes and no rush",
  description: "A café where scrolling pours the milk. Watch a leaf form in the cup, then pour your own.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${ultra.variable} ${bricolage.variable}`}>{children}</div>;
}
