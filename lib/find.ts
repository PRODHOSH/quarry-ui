import { CLOSEST } from "@/lib/words";

/** Little words that say nothing about what somebody is after. */
const SMALL = new Set("a an and for from how i in is it my of on or the to use want with do can get some me what where".split(" "));
/** Words people type for the same thing. The word itself always counts for more than one of its neighbours. */
const SAME = [
  "modal popup dialog overlay drawer",
  "navbar nav menu navigation header",
  "accordion collapse expand collapsible disclosure",
  "hero header banner landing",
  "price prices pricing plan plans cost checkout receipt",
  "otp verification 2fa passcode code login",
  "date dates calendar datepicker schedule",
  "carousel slider gallery slideshow swiper",
  "spinner loading loader progress skeleton",
  "404 error missing",
  "faq question questions answer answers problem problems",
  "button cta",
  "toggle switch checkbox",
  "input field textbox form",
  "restaurant food pizza pizzeria cafe café coffee",
  "doctor dentist dental clinic hospital medical",
  "gym fitness workout",
  "salon hair beauty spa",
  "typography heading headline font type text",
  "ai chatgpt copilot codex mcp prompt",
  "photo photos picture pictures image images",
  "store shop ecommerce product fashion clothes",
  "startup saas software",
  "property house home homes",
  "school course learning education coaching",
  "portfolio resume cv student photographer",
  "feature features bento showcase",
  "before after compare comparison",
  "signature sign contact letter",
  "dark black night",
  "light white bright",
  "color colour colours colors theme theming palette",
  "setup install installation start",
  "mouse cursor pointer hover",
].map((row) => row.split(" "));

/** Whole words and their beginnings count, so "art" does not find "start". A plural finds the single one. */
const has = (text: string, w: string) => ` ${text}`.includes(` ${w}`) || (w.length > 3 && w.endsWith("s") && ` ${text}`.includes(` ${w.slice(0, -1)}`));
const near = (w: string) => SAME.filter((row) => row.includes(w)).flat();
const split = (text: string) => text.trim().toLowerCase().split(/[^\p{L}\p{N}@.]+/u).filter(Boolean);

export type Findable = { /** File name, for the closest matches. */ name?: string; title: string; /** What it is, such as its kind and section. */ about: string; /** Its description and the plain words for it. */ extra: string; /** A brand comes after everything we made, unless it is asked for by name. */ brand?: boolean };
export type Found<T> = { hits: T[]; /** Nothing had the words, so these are only the closest. */ close: boolean };

function score<T>(items: T[], read: (item: T) => Findable, words: string[]): T[] {
  const scored = items.map((item) => {
    const i = read(item), title = i.title.toLowerCase(), about = i.about.toLowerCase();
    const points = words.map((w) => {
      if (has(title, w)) return 6;
      if (has(about, w)) return 4;
      if (has(i.extra, w) || (w.length > 4 && has(title, w.slice(0, -1)))) return 3;
      const others = near(w);
      return others.some((n) => has(title, n)) ? 2.5 : others.some((n) => has(about, n)) ? 2 : others.some((n) => has(i.extra, n)) ? 1 : 0;
    });
    // Being named in the description as well breaks a tie.
    const sum = points.reduce<number>((n, x) => n + x, words.filter((w) => has(i.extra, w)).length / 2 + (title.startsWith(words[0]) ? 3 : 0));
    return { item, sum, found: points.filter(Boolean).length, later: !!i.brand && !words.some((w) => has(title, w)) };
  });
  // What has the most of the words. The ones that only just touch on it are left out.
  const ours = scored.filter((x) => !x.later && x.found), pool = ours.length ? ours : scored.filter((x) => x.found);
  const most = Math.max(0, ...pool.map((x) => x.found)), top = Math.max(0, ...pool.filter((x) => x.found === most).map((x) => x.sum));
  return most ? scored.filter((x) => x.found === most && x.sum >= top * 0.34).sort((a, b) => Number(a.later) - Number(b.later) || b.sum - a.sum).map((x) => x.item) : [];
}

/** How many letters have to change to get from one word to the other. */
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** The one search of this site. The box in the top bar and the filter on every list both use it, so a word finds the same things in both. */
export function find<T>(items: T[], read: (item: T) => Findable, query: string): Found<T> {
  const typed = split(query), useful = typed.filter((w) => !SMALL.has(w)), words = useful.length ? useful : typed;
  if (!words.length) return { hits: items, close: false };
  // Things we know we do not have yet.
  const known = Object.entries(CLOSEST).find(([asked]) => words.some((w) => asked.split(" ").includes(w)))?.[1];
  const exact = score(items, read, words);
  if (exact.some((i) => !read(i).brand) || (exact.length && !known)) return { hits: exact, close: false };
  if (known) {
    const hits = known.map((n) => items.find((i) => read(i).name === n)).filter((i): i is NonNullable<typeof i> => !!i);
    if (hits.length) return { hits: [...hits, ...exact], close: true };
  }
  // A slip of the keyboard: swap each word for the nearest one we know.
  const all = new Set([...SAME.flat(), ...items.flatMap((i) => { const r = read(i); return split(`${r.title} ${r.about} ${r.brand ? "" : r.extra}`); })]);
  const meant = words.map((w) => {
    let best = w, least = w.length > 6 ? 3 : w.length > 3 ? 2 : 1;
    if (!all.has(w)) for (const other of all) if (Math.abs(other.length - w.length) < least) { const d = distance(w, other); if (d < least) { best = other; least = d; } }
    return best;
  });
  return { hits: meant.join() === words.join() ? [] : score(items, read, meant), close: true };
}
