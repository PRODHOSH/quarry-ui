// Writes lib/media.json: a short fingerprint of every still in public/thumbs and every clip in public/clips.
// The site adds it to the address (/clips/pull-cord.mp4?v=1a2b3c4d), so browsers may keep the file for a year and
// still get a new one the moment it changes. Runs before every build.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const media = {};
for (const [dir, key] of [["thumbs", "still"], ["clips", "clip"]]) {
  if (!existsSync(`public/${dir}`)) continue;
  for (const file of readdirSync(`public/${dir}`).sort()) {
    if (file.startsWith(".")) continue;
    const name = file.replace(/\.\w+$/, "");
    (media[name] ??= {})[key] = createHash("sha256").update(readFileSync(`public/${dir}/${file}`)).digest("hex").slice(0, 8);
  }
}
const sorted = Object.fromEntries(Object.entries(media).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("lib/media.json", `{\n${Object.entries(sorted).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
console.log(`${Object.keys(sorted).length} items in lib/media.json`);
