import type { Metadata } from "next";
import localFont from "next/font/local";

const dela = localFont({ src: "../../fonts/DelaGothicOne.woff2", weight: "400", variable: "--font-dela" });
const familjen = localFont({ src: "../../fonts/FamiljenGrotesk.woff2", weight: "400 700", variable: "--font-familjen" });

export const metadata: Metadata = {
  title: "Flockdesk, nine thousand questions and six answers",
  description: "A support inbox that sorts itself. Watch a flock of messages land by kind, then empty the inbox yourself.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${dela.variable} ${familjen.variable}`}>{children}</div>;
}
