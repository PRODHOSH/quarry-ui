import type { Metadata } from "next";
import { Dela_Gothic_One, Familjen_Grotesk } from "next/font/google";

const dela = Dela_Gothic_One({ subsets: ["latin"], weight: "400", variable: "--font-dela" });
const familjen = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-familjen" });

export const metadata: Metadata = {
  title: "Flockdesk, nine thousand questions and six answers",
  description: "A support inbox that sorts itself. Watch a flock of messages land by kind, then empty the inbox yourself.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${dela.variable} ${familjen.variable}`}>{children}</div>;
}
