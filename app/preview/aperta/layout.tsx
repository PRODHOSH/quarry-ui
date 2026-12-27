import type { Metadata } from "next";
import localFont from "next/font/local";

/** Atkinson was drawn for people with low vision. Unbounded is all circles, like a tray of lenses. */
const unbounded = localFont({ src: "../../fonts/Unbounded.woff2", weight: "200 900", variable: "--font-unbounded" });
const atkinson = localFont({ src: [{ path: "../../fonts/AtkinsonHyperlegible-400.woff2", weight: "400" }, { path: "../../fonts/AtkinsonHyperlegible-700.woff2", weight: "700" }], variable: "--font-atkinson" });

export const metadata: Metadata = {
  title: "Aperta Eye Clinic, a proper look at your eyes",
  description: "Forty-minute eye exams, same-week glasses and a specialist in the next room.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${unbounded.variable} ${atkinson.variable}`}>{children}</div>;
}
