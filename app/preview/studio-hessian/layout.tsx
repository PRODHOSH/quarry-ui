import type { Metadata } from "next";
import localFont from "next/font/local";

const federo = localFont({ src: "../../fonts/Federo.woff2", weight: "400", variable: "--font-federo" });
const mulish = localFont({ src: "../../fonts/Mulish.woff2", weight: "200 1000", variable: "--font-mulish" });

export const metadata: Metadata = {
  title: "Studio Hessian, rooms from the floor up",
  description: "An interior studio that starts with the floor. Watch a room build itself, then change its colours.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${federo.variable} ${mulish.variable}`}>{children}</div>;
}
