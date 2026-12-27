import type { Metadata } from "next";
import { Aboreto, Albert_Sans } from "next/font/google";

const aboreto = Aboreto({ subsets: ["latin"], weight: "400", variable: "--font-aboreto" });
const albert = Albert_Sans({ subsets: ["latin"], variable: "--font-albert" });

export const metadata: Metadata = {
  title: "Sundial House, fourteen homes drawn around the light",
  description: "A small apartment house on Linden Street. Watch the sun cross it for one day and pick a home by its light.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${aboreto.variable} ${albert.variable}`}>{children}</div>;
}
