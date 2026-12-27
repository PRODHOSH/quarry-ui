import { AGENTS, buildPrompt, type AgentId } from "../lib/prompts";
import type { RegistryItem } from "../lib/registry-types";
import { person } from "./auth";
import { cookie, hmac, json, log, readBody, same, type Env } from "./http";

/** Prompts anyone can copy before they have to sign in. */
const FREE = 2;
/** A looser cap per network that catches people who clear their cookies again and again. */
const NETWORK = 12;
const COOKIE = "qpc";

/**
 * Hands out a prompt. Signed in people get as many as they like. Everyone else gets FREE, counted in a signed
 * cookie and backed up per network in the database.
 */
export async function prompt(request: Request, env: Env) {
  const body = await readBody(request);
  const name = String(body?.name ?? ""), agent = String(body?.agent ?? "");
  if (!/^[a-z0-9-]{1,64}$/.test(name) || !(agent === "default" || AGENTS.some((a) => a.id === agent))) return json({ error: "Unknown item." }, 404);

  const [file, who] = await Promise.all([env.ASSETS.fetch(new URL(`/r/${name}.json`, request.url)), person(request, env).catch((e) => (log("prompt account", e), null))]);
  if (!file.ok) return json({ error: "Unknown item." }, 404);
  const item = (await file.json()) as RegistryItem & { files?: { content?: string }[] };
  if (!item.categories) return json({ error: "Unknown item." }, 404);
  const text = () => buildPrompt(agent as AgentId, { item, source: item.categories.includes("templates") ? "" : (item.files?.[0]?.content ?? "") });
  if (who) return json({ prompt: text(), unlimited: true, remaining: null });

  const secret = env.PROMPT_SECRET;
  if (!secret) return json({ error: "Not set up." }, 503);
  const [n = "", sig = ""] = (cookie(request, COOKIE) ?? "").split(".");
  const used = /^\d{1,3}$/.test(n) && same(sig, await hmac(secret, n)) ? Number(n) : 0;
  const remember = async (count: number) => ({ "Set-Cookie": `${COOKIE}=${count}.${await hmac(secret, String(count))}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` });

  if (used >= FREE || !(await networkAllows(request, env, secret))) return json({ error: "limit", free: FREE }, 403, await remember(Math.max(used, FREE)));
  return json({ prompt: text(), unlimited: false, remaining: FREE - used - 1 }, 200, await remember(used + 1));
}

/** Counts one use. If the database is away the answer is yes, because the cookie is the main limit. */
async function networkAllows(request: Request, env: Env, secret: string) {
  try {
    const id = await hmac(secret, `ip:${request.headers.get("CF-Connecting-IP") ?? "unknown"}`);
    const row = await env.DB.prepare(
      "INSERT INTO prompt_usage (id, count) VALUES (?1, 1) ON CONFLICT (id) DO UPDATE SET count = count + 1, updated_at = unixepoch() WHERE count < ?2 RETURNING count",
    ).bind(id, NETWORK).first();
    return row !== null;
  } catch (e) {
    log("prompt counter", e);
    return true;
  }
}
