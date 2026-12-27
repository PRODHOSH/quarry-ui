import type { Metadata } from "next";
import localFont from "next/font/local";

const saira = localFont({ src: "../../fonts/SairaStencil.woff2", weight: "100 900", variable: "--font-saira" });
const plex = localFont({ src: "../../fonts/IBMPlexSans.woff2", weight: "100 700", variable: "--font-plex" });

export const metadata: Metadata = {
  title: "Ninebore, parts cut to four microns",
  description: "A machine shop where scrolling runs the machine. Watch a block of metal become a finished part, then price your own.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${saira.variable} ${plex.variable}`}>{children}</div>;
}
