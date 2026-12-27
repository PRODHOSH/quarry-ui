import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { Suspense } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { getNav } from "@/lib/nav";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import "./globals.css";

const figtree = localFont({ src: "./fonts/Figtree.woff2", weight: "300 900", variable: "--font-figtree" });
const spaceMono = localFont({ src: [{ path: "./fonts/SpaceMono-400.woff2", weight: "400" }, { path: "./fonts/SpaceMono-700.woff2", weight: "700" }], variable: "--font-space-mono" });
// Display fonts used by the per-component presets. They load on demand and are not preloaded.
const instrument = localFont({ src: "./fonts/InstrumentSerif.woff2", weight: "400", preload: false, variable: "--font-instrument" });
const orbitron = localFont({ src: "./fonts/Orbitron.woff2", weight: "400 900", preload: false, variable: "--font-orbitron" });
const sora = localFont({ src: "./fonts/Sora.woff2", weight: "100 800", preload: false, variable: "--font-sora" });
const fraunces = localFont({ src: "./fonts/Fraunces.woff2", weight: "100 900", preload: false, variable: "--font-fraunces" });
const jetbrains = localFont({ src: "./fonts/JetBrainsMono.woff2", weight: "100 800", preload: false, variable: "--font-jetbrains" });
const bricolage = localFont({ src: "./fonts/BricolageGrotesque.woff2", weight: "200 800", preload: false, variable: "--font-bricolage" });
const chakra = localFont({ src: [{ path: "./fonts/ChakraPetch-400.woff2", weight: "400" }, { path: "./fonts/ChakraPetch-500.woff2", weight: "500" }, { path: "./fonts/ChakraPetch-600.woff2", weight: "600" }, { path: "./fonts/ChakraPetch-700.woff2", weight: "700" }], preload: false, variable: "--font-chakra" });
const poppins = localFont({ src: [{ path: "./fonts/Poppins-400.woff2", weight: "400" }, { path: "./fonts/Poppins-500.woff2", weight: "500" }, { path: "./fonts/Poppins-600.woff2", weight: "600" }, { path: "./fonts/Poppins-700.woff2", weight: "700" }], preload: false, variable: "--font-poppins" });
const plex = localFont({ src: "./fonts/IBMPlexSans.woff2", weight: "100 700", preload: false, variable: "--font-plex" });
const manrope = localFont({ src: "./fonts/Manrope.woff2", weight: "200 800", preload: false, variable: "--font-manrope" });
const anton = localFont({ src: "./fonts/Anton.woff2", weight: "400", preload: false, variable: "--font-anton" });
const hanken = localFont({ src: "./fonts/HankenGrotesk.woff2", weight: "100 900", preload: false, variable: "--font-hanken" });
const dmSans = localFont({ src: "./fonts/DMSans.woff2", weight: "100 1000", preload: false, variable: "--font-dm-sans" });
const syne = localFont({ src: "./fonts/Syne.woff2", weight: "400 800", preload: false, variable: "--font-syne" });
const outfit = localFont({ src: "./fonts/Outfit.woff2", weight: "100 900", preload: false, variable: "--font-outfit" });
const playfair = localFont({ src: "./fonts/PlayfairDisplay.woff2", weight: "400 900", preload: false, variable: "--font-playfair" });
const grotesk = localFont({ src: "./fonts/SpaceGrotesk.woff2", weight: "300 700", preload: false, variable: "--font-grotesk" });
const bagel = localFont({ src: "./fonts/BagelFatOne.woff2", weight: "400", preload: false, variable: "--font-bagel" });
const caprasimo = localFont({ src: "./fonts/Caprasimo.woff2", weight: "400", preload: false, variable: "--font-caprasimo" });
const shrikhand = localFont({ src: "./fonts/Shrikhand.woff2", weight: "400", preload: false, variable: "--font-shrikhand" });
const rozha = localFont({ src: "./fonts/RozhaOne.woff2", weight: "400", preload: false, variable: "--font-rozha" });
const unbounded = localFont({ src: "./fonts/Unbounded.woff2", weight: "200 900", preload: false, variable: "--font-unbounded" });
const gabarito = localFont({ src: "./fonts/Gabarito.woff2", weight: "400 900", preload: false, variable: "--font-gabarito" });
const pen = localFont({ src: "./fonts/ReenieBeanie.woff2", weight: "400", preload: false, variable: "--font-pen" });
const presetFonts = [pen, bagel, caprasimo, shrikhand, rozha, unbounded, gabarito, instrument, orbitron, sora, fraunces, jetbrains, bricolage, chakra, poppins, plex, grotesk, syne, outfit, playfair, dmSans, manrope, anton, hanken].map((f) => f.variable).join(" ");
const generalSans = localFont({
  src: [
    { path: "./fonts/GeneralSans-400.woff2", weight: "400" },
    { path: "./fonts/GeneralSans-500.woff2", weight: "500" },
    { path: "./fonts/GeneralSans-600.woff2", weight: "600" },
  ],
  variable: "--font-general-sans",
  display: "swap",
});
const geistMono = localFont({ src: "./fonts/GeistMono.woff2", weight: "100 900", variable: "--font-geist-mono" });

const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "G-PGZKRBR77B";
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID ?? "zzoo1ysf72";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — ${SITE_TAGLINE}`, template: `%s — ${SITE_NAME}` },
  description:
    "A free library of production-ready React components and templates. Install with shadcn or hand a prompt to your AI tool.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`dark ${figtree.variable} ${presetFonts} ${spaceMono.variable} ${generalSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        {GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag("js", new Date());
gtag("config", "${GA_ID}");`}</Script>
          </>
        )}
        {/* Waits until the page is done, and skips the previews that run inside a frame. */}
        {CLARITY_ID && (
          <Script id="clarity" strategy="lazyOnload">{`if (window.top === window) (function(c,l,a,r,i,t,y){
c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${CLARITY_ID}");`}</Script>
        )}
        <Suspense fallback={null}>
          <AppShell nav={getNav()}>
            {children}
          </AppShell>
        </Suspense>
      </body>
    </html>
  );
}
