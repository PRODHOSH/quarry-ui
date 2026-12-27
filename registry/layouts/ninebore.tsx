import type { Metadata } from "next";
import { IBM_Plex_Sans, Saira_Stencil } from "next/font/google";

const saira = Saira_Stencil({ subsets: ["latin"], variable: "--font-saira" });
const plex = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-plex" });

export const metadata: Metadata = {
  title: "Ninebore, parts cut to four microns",
  description: "A machine shop where scrolling runs the machine. Watch a block of metal become a finished part, then price your own.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${saira.variable} ${plex.variable}`}>{children}</div>;
}
