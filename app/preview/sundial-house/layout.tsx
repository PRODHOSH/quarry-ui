import type { Metadata } from "next";
import localFont from "next/font/local";

const aboreto = localFont({ src: "../../fonts/Aboreto.woff2", weight: "400", variable: "--font-aboreto" });
const albert = localFont({ src: "../../fonts/AlbertSans.woff2", weight: "100 900", variable: "--font-albert" });

export const metadata: Metadata = {
  title: "Sundial House, fourteen homes drawn around the light",
  description: "A small apartment house on Linden Street. Watch the sun cross it for one day and pick a home by its light.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${aboreto.variable} ${albert.variable}`}>{children}</div>;
}
