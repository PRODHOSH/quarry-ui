import type { Metadata } from "next";
import { Federo, Mulish } from "next/font/google";

const federo = Federo({ subsets: ["latin"], weight: "400", variable: "--font-federo" });
const mulish = Mulish({ subsets: ["latin"], variable: "--font-mulish" });

export const metadata: Metadata = {
  title: "Studio Hessian, rooms from the floor up",
  description: "An interior studio that starts with the floor. Watch a room build itself, then change its colours.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${federo.variable} ${mulish.variable}`}>{children}</div>;
}
