import type { Metadata } from "next";
import localFont from "next/font/local";

const gabarito = localFont({ src: "../../fonts/Gabarito.woff2", weight: "400 900", variable: "--font-gabarito" });
const nunito = localFont({ src: "../../fonts/NunitoSans.woff2", weight: "200 1000", variable: "--font-nunito-sans" });

export const metadata: Metadata = {
  title: "Mintwell Dental, teeth you can forget about",
  description: "A calm neighbourhood dentist with prices on the wall, same-day crowns and clear aligners.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${gabarito.variable} ${nunito.variable}`}>{children}</div>;
}
