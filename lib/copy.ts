/**
 * Puts text on the clipboard. The text may still be on its way from the server: Safari only allows that when the copy
 * itself starts inside the click, so the promise is handed over instead of being waited for.
 */
export async function copyText(text: string | Promise<string>) {
  if (typeof text === "string") return navigator.clipboard.writeText(text);
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    try {
      return await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })]);
    } catch {
      // Some browsers take only finished text. The plain way below still works there.
    }
  }
  return navigator.clipboard.writeText(await text);
}
