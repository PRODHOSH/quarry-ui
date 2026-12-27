import type { Metadata } from "next";
import { Londrina_Solid, Onest } from "next/font/google";

const londrina = Londrina_Solid({ subsets: ["latin"], weight: "900", variable: "--font-londrina" });
const onest = Onest({ subsets: ["latin"], variable: "--font-onest" });

export const metadata: Metadata = {
  title: "Proofwell, maths and physics in groups of eight",
  description: "A small coaching class for Class 9 to 12. Watch one real proof being drawn, then move the point yourself.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${londrina.variable} ${onest.variable}`}>{children}</div>;
}
