import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const dynamic = "force-static";
export const alt = `${SITE_NAME}: free React components and templates with real motion`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const logo = `data:image/png;base64,${readFileSync(join(process.cwd(), "public/brand/logo.png")).toString("base64")}`;

// Twelve stills from public/thumbs on one picture, because the image renderer cannot read webp.
const wall = `data:image/jpeg;base64,${readFileSync(join(process.cwd(), "app/og-wall.jpg")).toString("base64")}`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#090909", color: "#fff", fontFamily: "sans-serif", overflow: "hidden" }}>
        <img src={wall} alt="" width={620} height={630} style={{ position: "absolute", right: 0, top: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 0 60px 72px", width: 660, position: "relative" }}>
          <img src={logo} alt="" width={236} height={53} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 68, lineHeight: 1.06, letterSpacing: -2.5 }}>Moving parts for</div>
            <div style={{ display: "flex", fontSize: 68, lineHeight: 1.06, letterSpacing: -2.5 }}>React websites</div>
            <div style={{ display: "flex", marginTop: 26, fontSize: 27, lineHeight: 1.42, color: "rgba(255,255,255,0.7)", maxWidth: 480 }}>Copy one into your project with one command, and the file is yours.</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
