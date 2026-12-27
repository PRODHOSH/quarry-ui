import { callback, forget, isProvider, login, logout, person, providers } from "./auth";
import { allowed, json, log, readBody, type Env } from "./http";
import { prompt } from "./prompt";

const KINDS = ["components", "templates", "backgrounds", "loaders", "design"];
/** Stands in for a chat or course that someone made in a demo app a moment ago. See app/preview/made-up.ts. */
const MADE_UP = "quarry-made-up";

/**
 * The site itself is plain files, served without running any of this. Only three things come here (see
 * run_worker_first in wrangler.jsonc): the API, films, and demo app pages whose address is made up while you use them.
 */
export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/api/")) return await api(request, url, env);
      if (url.pathname.startsWith("/preview/")) return await madeUp(request, url, env);
      return await film(request, env);
    } catch (e) {
      log("request", e, { method: request.method, path: url.pathname });
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  },

  /** Once a day: forget sessions that ran out and prompt counters nobody used for 90 days, as the privacy policy says. */
  async scheduled(_event, env) {
    try {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM sessions WHERE expires_at < unixepoch()"),
        env.DB.prepare("DELETE FROM prompt_usage WHERE updated_at < unixepoch() - 90 * 86400"),
      ]);
    } catch (e) {
      log("cleanup", e);
      throw e;
    }
  },
} satisfies ExportedHandler<Env>;

async function api(request: Request, url: URL, env: Env) {
  const [, , a, b, c] = url.pathname.split("/"), { method } = request;

  if (method === "GET") {
    if (!(await allowed(env.READS, request))) return busy();
    if (a === "health" && !b) return health(env);
    if (a === "auth" && b === "providers") return providers(env);
    if (a === "auth" && b === "login" && isProvider(c)) return login(url, env, c);
    if (a === "auth" && b === "callback" && isProvider(c)) return callback(request, url, env, c);
    if (a === "me" && !b) return me(request, env);
    return json({ error: "Not found." }, 404);
  }

  // Everything below changes something, so it has to come from a page of this site.
  if (request.headers.get("Origin") !== url.origin) return json({ error: "Not allowed." }, 403);
  if (!(await allowed(env.WRITES, request))) return busy();

  if (method === "POST" && a === "error" && !b) return broken(request);
  if (method === "POST" && a === "prompt" && !b) return prompt(request, env);
  if (method === "POST" && a === "waitlist" && !b) return waitlist(request, env);
  if (method === "POST" && a === "auth" && b === "logout") return logout(request, env);
  if ((method === "PUT" || method === "DELETE") && a === "bookmarks" && !b) return bookmark(request, env);
  return json({ error: "Not found." }, 404);
}

const busy = () => json({ error: "Too many requests. Wait a minute and try again." }, 429, { "Retry-After": "60" });

/** For uptime monitors: 200 when the Worker and the database both answer. */
async function health(env: Env) {
  try {
    await env.DB.prepare("SELECT 1").first();
    return json({ ok: true });
  } catch (e) {
    log("health", e);
    return json({ ok: false }, 503);
  }
}

/** An error in someone's browser, sent by lib/report.ts. It only goes to the log. */
async function broken(request: Request) {
  const body = await readBody(request), text = (k: string, max: number) => String(body?.[k] ?? "").slice(0, max);
  if (text("line", 300)) console.error(JSON.stringify({ event: "browser", where: text("where", 10), path: text("path", 200), error: text("line", 300), stack: text("stack", 900) }));
  return new Response(null, { status: 204 });
}

async function me(request: Request, env: Env) {
  const user = await person(request, env);
  if (!user) return forget({ user: null, bookmarks: [] });
  const { results } = await env.DB.prepare("SELECT kind, slug FROM bookmarks WHERE user_id = ? ORDER BY created_at").bind(user.id).all<{ kind: string; slug: string }>();
  return json({ user, bookmarks: results.map((r) => `${r.kind}:${r.slug}`) });
}

async function bookmark(request: Request, env: Env) {
  const [user, body] = await Promise.all([person(request, env), readBody(request)]);
  if (!user) return forget({ error: "Sign in first." }, 401);
  const kind = String(body?.kind ?? ""), slug = String(body?.slug ?? "");
  if (!KINDS.includes(kind) || !/^[a-z0-9][a-z0-9.-]{0,63}$/.test(slug)) return json({ error: "Unknown item." }, 400);
  const query =
    request.method === "PUT"
      ? "INSERT INTO bookmarks (user_id, kind, slug) SELECT ?1, ?2, ?3 WHERE (SELECT count(*) FROM bookmarks WHERE user_id = ?1) < 1000 ON CONFLICT DO NOTHING"
      : "DELETE FROM bookmarks WHERE user_id = ?1 AND kind = ?2 AND slug = ?3";
  await env.DB.prepare(query).bind(user.id, kind, slug).run();
  return json({ ok: true });
}

async function waitlist(request: Request, env: Env) {
  const email = String((await readBody(request))?.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);
  // The answer is the same for a new address and one already on the list, so nobody can look people up.
  await env.DB.prepare("INSERT INTO waitlist (email) VALUES (?) ON CONFLICT DO NOTHING").bind(email).run();
  return json({ ok: true });
}

/**
 * Plain files cannot be sent in pieces, and Safari will not play a film otherwise. So films pass through here once.
 * Cloudflare keeps the whole film in front of this Worker and cuts the pieces out of that copy.
 */
async function film(request: Request, env: Env) {
  const file = await env.ASSETS.fetch(new Request(request.url, { method: request.method }));
  if (file.status !== 200) return file;
  const headers = new Headers(file.headers);
  headers.set("Cache-Control", new URL(request.url).searchParams.has("v") ? "public, max-age=31536000, immutable" : "public, max-age=86400, stale-while-revalidate=604800");
  headers.set("Accept-Ranges", "bytes");
  return new Response(file.body, { headers });
}

/** A chat you just started in a demo has an address no file exists for. It gets the page made for MADE_UP, with its own id. */
async function madeUp(request: Request, url: URL, env: Env) {
  const file = await env.ASSETS.fetch(request);
  if (file.status !== 404 || request.method !== "GET") return file;
  const [, before, id, after] = url.pathname.match(/^(\/preview\/(?:ai-chat\/c|lms\/content)\/)([\w-]{1,80})((?:\/|\.txt).*)?$/) ?? [];
  if (!id) return file;
  const page = await env.ASSETS.fetch(new URL(before + MADE_UP + (after ?? ""), url));
  if (!page.ok) return file;
  const headers = new Headers(page.headers);
  for (const h of ["Content-Length", "ETag"]) headers.delete(h);
  headers.set("Cache-Control", "no-store");
  return new Response((await page.text()).replaceAll(MADE_UP, id), { headers });
}
