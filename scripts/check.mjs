// The house rules, checked by a machine so nobody has to remember them. Run it with `npm run check`.
// GitHub runs the same file on every pull request. It only reads files and never changes anything.
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const json = (path) => JSON.parse(read(path));
const problems = [];
const notes = [];
const problem = (file, text, fix) => problems.push({ file, text, fix });
const note = (file, text, fix) => notes.push({ file, text, fix });

const { items } = json("registry.json");
const kinds = read("lib/kinds.ts");
const demoIndex = read("registry/demos/index.ts");
const media = json("lib/media.json");
const pascal = (name) => name.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const imports = (code) => [...code.matchAll(/^(?:import|export)\b[^"';=]*\sfrom\s+"([^"]+)"|^import\s+"([^"]+)"|\bimport\("([^"]+)"\)/gm)].map((m) => m[1] ?? m[2] ?? m[3]);
const packageOf = (path) => path.split("/").slice(0, path.startsWith("@") ? 2 : 1).join("/");

// Old addresses that still work, so links people saved keep installing.
const RENAMED = ["ai-chat-template", "file-manager-template"];

const seen = new Set();
for (const item of items) {
  const { name, categories, files } = item;
  const isTemplate = categories[0] === "templates";
  const isLoader = categories[0] === "loaders";

  if (seen.has(name)) problem("registry.json", `Two entries are called \`${name}\`.`, "Give one of them another name.");
  seen.add(name);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) problem("registry.json", `\`${name}\` is not in kebab case.`, "Write it like `paper-lantern`.");
  for (const field of ["title", "description", "docs"]) if (!item[field]?.trim()) problem("registry.json", `\`${name}\` has no ${field}.`, `Add a \`${field}\` to its entry.`);
  if (/\u2014/.test(JSON.stringify(item))) problem("registry.json", `The words for \`${name}\` use a long dash.`, "Use a full stop or a comma.");

  // Files on disk, and the copy people install.
  const missing = files.filter((f) => !existsSync(f.path));
  for (const f of missing) problem("registry.json", `\`${name}\` lists \`${f.path}\`, which does not exist.`, "Fix the path or add the file.");
  const built = `public/r/${name}.json`;
  if (!existsSync(built)) problem(built, `\`${name}\` has no install file.`, "Run `npm run registry:build` and commit `public/r`.");
  else if (!missing.length) {
    const made = json(built);
    const same = made.title === item.title && made.description === item.description && made.docs === item.docs && files.length === made.files.length && files.every((f, i) => made.files[i].content === read(f.path));
    if (!same) problem(built, `The install file for \`${name}\` is older than its source.`, "Run `npm run registry:build` and commit `public/r`.");
  }

  // The card.
  const still = `public/thumbs/${name}.webp`;
  const clip = `public/clips/${name}.mp4`;
  if (!existsSync(still)) problem(still, `\`${name}\` has no picture.`, "Save a 900 by 563 still there, then run `npm run media`.");
  if (!existsSync(clip) && !isLoader) note(clip, `\`${name}\` has no film.`, "Record a short one, or say in the pull request that you could not and we will.");

  if (isTemplate || missing.length) continue;

  if (!isLoader && !kinds.includes(`"${name}"`)) problem("lib/kinds.ts", `\`${name}\` has no kind, so it would land under More.`, "Add it to the kind it belongs to.");
  if (!existsSync(`registry/demos/${name}.tsx`)) problem(`registry/demos/${name}.tsx`, `\`${name}\` has no preview.`, "Add one with a default export, then run `npm run demos`.");
  else if (!demoIndex.includes(`"${name}"`)) problem("registry/demos/index.ts", `The preview of \`${name}\` is not in the index.`, "Run `npm run demos`.");

  // The component itself.
  const { path } = files[0];
  const code = read(path);
  if (!/export (async )?(function|const) [A-Z]/.test(code)) problem(path, "It has no named export.", `Export it as \`${pascal(name)}\`.`);
  if (!code.includes("className")) problem(path, "It does not take a `className`.", "Accept one and merge it with `cn()`.");
  const known = new Set(["react", "react-dom", "next", ...(item.dependencies ?? []).map((d) => d.replace(/(.)@.*$/, "$1"))]);
  for (const from of imports(code)) {
    if (from === "@/lib/utils") continue;
    if (/^[.@]\//.test(from) || from.startsWith("..")) problem(path, `It imports \`${from}\`, which people will not have.`, "Keep it to one file. Only `@/lib/utils` may come from the project.");
    else if (!known.has(packageOf(from))) problem("registry.json", `\`${name}\` uses \`${packageOf(from)}\` but does not list it.`, "Add it to `dependencies` in its entry.");
  }
  if (/\bfetch\(|XMLHttpRequest|new WebSocket/.test(code)) problem(path, "It talks to the network.", "Take the data as a prop and let people load it their own way.");
  const cancelled = code.split("\n").findIndex((line) => /(^|[\s"'`])outline-none/.test(line) && /focus-visible:outline-(?!none)/.test(line));
  if (cancelled >= 0) problem(path, `Line ${cancelled + 1} hides the focus outline it is trying to show.`, "Remove `outline-none`.");
  // Loaders are meant to move, and things that only follow the scrollbar move because the reader does.
  if (!isLoader && /requestAnimationFrame|gsap|\.animate\(|\banimate=|whileInView/.test(code) && !/reduced-?motion/i.test(code)) note(path, "It moves, but never asks about reduced motion.", "Hold still when `prefers-reduced-motion` is on.");
}

// Things that point at items which are gone.
for (const file of readdirSync("public/r")) {
  const name = file.replace(/\.json$/, "");
  if (name !== "registry" && !seen.has(name) && !RENAMED.includes(name)) problem(`public/r/${file}`, "This install file belongs to nothing.", "Delete it, or add its entry to `registry.json`.");
}

// Pictures and films: the fingerprints, and the weight.
for (const [dir, key, limit] of [["thumbs", "still", 450], ["clips", "clip", 2000]]) {
  for (const file of readdirSync(`public/${dir}`).filter((f) => !f.startsWith("."))) {
    const path = `public/${dir}/${file}`;
    const mark = createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 8);
    if (media[file.replace(/\.\w+$/, "")]?.[key] !== mark) problem("lib/media.json", `It does not know the newest \`${path}\`.`, "Run `npm run media` and commit `lib/media.json`.");
    const kb = Math.round(statSync(path).size / 1000);
    if (kb > limit) problem(path, `It is ${kb} KB. The limit is ${limit} KB.`, "Make it smaller. Shorter films help most.");
  }
}

// The examples. Each one is read as the whole page people paste, so a name that does not exist shows up here and not on their screen.
{
  const { default: ts } = await import("typescript");
  const usage = await import(`data:text/javascript,${encodeURIComponent(ts.transpileModule(read("lib/usage.ts"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText)}`);
  const root = process.cwd(), pages = new Map(items.filter((i) => i.categories[0] !== "templates" && i.docs).map((i) => [`${root}/registry/example-${i.name}.tsx`, usage.asPage(i.docs)]));
  const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile("tsconfig.json", ts.sys.readFile).config, ts.sys, root);
  Object.assign(options, { noEmit: true, incremental: false, paths: { "@/components/*": [`${root}/registry/quarry/*`], "@/*": [`${root}/*`] } });
  const host = ts.createCompilerHost(options), { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (f) => pages.has(f) || fileExists.call(host, f);
  host.readFile = (f) => pages.get(f) ?? readFile.call(host, f);
  host.getSourceFile = (f, ...rest) => (pages.has(f) ? ts.createSourceFile(f, pages.get(f), rest[0], true) : getSourceFile.call(host, f, ...rest));
  const program = ts.createProgram([`${root}/next-env.d.ts`, ...pages.keys()].filter((f) => host.fileExists(f)), options, host);
  for (const f of pages.keys()) {
    const page = program.getSourceFile(f), name = f.match(/example-(.*)\.tsx$/)[1];
    for (const e of [...program.getSyntacticDiagnostics(page), ...program.getSemanticDiagnostics(page)]) problem("registry.json", `The example for \`${name}\` would not work: ${ts.flattenDiagnosticMessageText(e.messageText, " ").slice(0, 160)}`, "Change `docs` in its entry so that it runs when somebody pastes it.");
  }
}

// Say it in a way people can act on.
const inActions = Boolean(process.env.GITHUB_ACTIONS);
const clean = (s) => s.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
for (const [list, level, mark] of [[problems, "error", "x"], [notes, "warning", "-"]])
  for (const p of list) console.log(inActions ? `::${level} file=${clean(p.file)}::${clean(`${p.text} ${p.fix}`)}` : `  ${mark} ${p.file}\n    ${p.text}\n    ${p.fix}\n`);

const verdict = problems.length ? `${problems.length} ${problems.length === 1 ? "thing" : "things"} to fix.` : `All ${items.length} items follow the house rules.`;
console.log(verdict + (notes.length ? ` ${notes.length} worth a look.` : ""));

if (process.env.GITHUB_STEP_SUMMARY) {
  const cell = (s) => s.replaceAll("|", "\\|").replaceAll("\n", " ");
  const table = (title, list) => (list.length ? `\n### ${title}\n\n| Where | What | How to fix it |\n|---|---|---|\n${list.map((p) => `| \`${cell(p.file)}\` | ${cell(p.text)} | ${cell(p.fix)} |`).join("\n")}\n` : "");
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## House rules\n\n${verdict}\n${table("To fix", problems)}${table("Worth a look", notes)}`);
}
process.exit(problems.length ? 1 : 0);
