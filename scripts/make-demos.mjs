// Writes registry/demos/index.ts from the files next to it, so each page loads only the demo it shows.
import fs from "node:fs";
const dir = new URL("../registry/demos/", import.meta.url);
const names = fs.readdirSync(dir).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4)).sort();
const text = `/**
 * Site only. One file per demo, loaded when its page opens, so a page never carries the code of the others.
 * Written by scripts/make-demos.mjs. Run \`npm run demos\` after adding one.
 */
import dynamic from "next/dynamic";
import type { ComponentType } from "react";

export const DEMOS: Record<string, ComponentType> = {
${names.map((n) => `  "${n}": dynamic(() => import("./${n}")),`).join("\n")}
};
`;
fs.writeFileSync(new URL("index.ts", dir), text);
console.log(`${names.length} demos`);
