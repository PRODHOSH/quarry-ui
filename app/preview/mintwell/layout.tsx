import type { Metadata } from "next";
import { Gabarito, Nunito_Sans } from "next/font/google";

const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });
const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito-sans" });

export const metadata: Metadata = {
  title: "Mintwell Dental, teeth you can forget about",
  description: "A calm neighbourhood dentist with prices on the wall, same-day crowns and clear aligners.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${gabarito.variable} ${nunito.variable}`}>{children}</div>;
}
