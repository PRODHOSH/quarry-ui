import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Unbounded } from "next/font/google";

/** Atkinson was drawn for people with low vision. Unbounded is all circles, like a tray of lenses. */
const unbounded = Unbounded({ subsets: ["latin"], variable: "--font-unbounded" });
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson" });

export const metadata: Metadata = {
  title: "Aperta Eye Clinic, a proper look at your eyes",
  description: "Forty-minute eye exams, same-week glasses and a specialist in the next room.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${unbounded.variable} ${atkinson.variable}`}>{children}</div>;
}
