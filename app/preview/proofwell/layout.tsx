import type { Metadata } from "next";
import localFont from "next/font/local";

const londrina = localFont({ src: "../../fonts/LondrinaSolid-900.woff2", weight: "900", variable: "--font-londrina" });
const onest = localFont({ src: "../../fonts/Onest.woff2", weight: "100 900", variable: "--font-onest" });

export const metadata: Metadata = {
  title: "Proofwell, maths and physics in groups of eight",
  description: "A small coaching class for Class 9 to 12. Watch one real proof being drawn, then move the point yourself.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${londrina.variable} ${onest.variable}`}>{children}</div>;
}
