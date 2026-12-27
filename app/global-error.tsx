"use client";

import { useEffect } from "react";
import { reloadIfOutdated, report } from "@/lib/report";

/** The last resort, for when the frame around the pages breaks. It uses nothing from the site, so it cannot break too. */
export default function GlobalError({ error }: { error: unknown }) {
  useEffect(() => {
    if (!reloadIfOutdated(error)) report(error, "layout");
  }, [error]);
  const button = { display: "inline-block", border: 0, borderRadius: 99, padding: "13px 24px", background: "#fff", color: "#000", font: "inherit", fontWeight: 500, cursor: "pointer" };
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#090909", color: "#fff", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <title>Something went wrong | Quarry UI</title>
        <main style={{ padding: 24, maxWidth: 420 }}>
          <h1 style={{ fontSize: 32, fontWeight: 500, letterSpacing: "-0.02em", margin: 0 }}>Quarry UI could not load</h1>
          <p style={{ color: "#a3a3a3", lineHeight: 1.6, margin: "16px 0 28px" }}>We have been told about it. A fresh page usually helps.</p>
          <button type="button" onClick={() => location.reload()} style={button}>Load it again</button>
        </main>
      </body>
    </html>
  );
}
