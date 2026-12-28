/** Puts changed settings into a usage example, so people can copy exactly what they see in the preview. */
export function withSettings(code: string, changed: Record<string, unknown>) {
  const name = code.match(/import \{ (\w+)/)?.[1];
  const start = name ? code.search(new RegExp(`<${name}\\b`)) : -1;
  if (!name || start < 0) return code;

  // Find where the opening tag ends, stepping over strings and anything in braces.
  let end = start + name.length + 1;
  for (let depth = 0, quote = ""; end < code.length; end++) {
    const c = code[end];
    if (quote) quote = c === quote ? "" : quote;
    else if (c === '"' || c === "`") quote = c;
    else if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === ">" && !depth && code[end - 1] !== "=") break;
  }
  if (code[end - 1] === "/") end--;

  let tag = code.slice(start, end).trimEnd();
  const lines = tag.includes("\n");
  for (const [key, value] of Object.entries(changed)) {
    const prop = typeof value === "string" ? `${key}=${/["\n]/.test(value) ? `{${JSON.stringify(value)}}` : `"${value}"`}` : value === true ? key : `${key}={${String(value)}}`;
    const old = new RegExp(`(\\s)${key}(=("[^"]*"|\\{[^{}]*\\}))?(?=\\s|$)`);
    if (old.test(tag)) tag = tag.replace(old, (_, space: string) => space + prop);
    else tag += (lines ? "\n  " : " ") + prop;
  }
  const rest = code.slice(end);
  return code.slice(0, start) + tag + (lines ? "\n" : rest.startsWith("/") ? " " : "") + rest.trimStart();
}

/** An example as a whole page file, so it can be pasted over app/page.tsx and just work. */
export function asPage(code: string) {
  if (code.includes("export default")) return code;
  const [imports, body, ...rest] = code.trim().split(/\n\n+/);
  if (!body) return code;
  // A server page may not hand a function to a component.
  const client = /=\{\s*(async\s*)?(\([^)]*\)|\w+)\s*=>/.test(body);
  const notes = rest.map((r) => r.replace(/^\/\/ ?/gm, ""));
  if (/"\/[\w-]+\.(jpe?g|png|webp)"/.test(body)) notes.unshift("Put your own pictures in the public folder and use their names here.");
  return [
    client && '"use client"',
    imports,
    `export default function Page() {\n  return (\n${body.replace(/^(?=.)/gm, "    ")}\n  )\n}`,
    notes.length > 0 && `/*\n${notes.join("\n\n").replace(/^(?=.)/gm, "  ")}\n*/`,
  ].filter(Boolean).join("\n\n");
}
