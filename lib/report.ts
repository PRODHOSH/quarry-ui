const sent = new Set<string>();

/** Tells the Worker's log about an error someone ran into: what broke and on which page, and nothing about the person. */
export function report(error: unknown, where: "page" | "layout" | "window") {
  const e = error instanceof Error ? error : new Error(String(error));
  const line = `${e.name}: ${e.message}`.slice(0, 300);
  // The same thing over and over is one problem, and a page in trouble should not send a flood.
  if (sent.has(line) || sent.size >= 5) return;
  sent.add(line);
  const stack = (e.stack ?? "").split("\n").slice(1, 6).join("\n").slice(0, 900);
  try {
    navigator.sendBeacon("/api/error", JSON.stringify({ where, line, stack, path: location.pathname.slice(0, 200) }));
  } catch {}
}

const AGAIN = "quarry-reloaded";

/**
 * A tab left open during an update asks for files that are gone. A fresh page fixes that, so it happens by itself, but
 * at most once a minute in case the real cause is something else. True when the page is on its way.
 */
export function reloadIfOutdated(error: unknown) {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  if (!/ChunkLoadError|Loading (CSS )?chunk|Failed to load chunk|dynamically imported module|module script failed/i.test(text)) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(AGAIN) ?? 0) < 60_000) return false;
    sessionStorage.setItem(AGAIN, String(Date.now()));
  } catch {
    return false;
  }
  location.reload();
  return true;
}
