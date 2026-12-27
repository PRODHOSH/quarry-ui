import { base64url, cookie, hash, json, sha256, token, type Env } from "./http";

export type Provider = "google" | "github";
type Profile = { subject: string; email: string | null; name: string | null; avatar: string | null };
export type Person = { id: string; email: string | null; name: string | null; avatar: string | null; provider: Provider };

const SESSION = "__Host-qs";
/** Holds nothing secret. It only tells the page that asking who is signed in is worth a request. */
const HINT = "qin";
const FLOW = "__Host-qf";
const DAYS = 60;

const keys = (env: Env, p: Provider) => {
  const [id, secret] = p === "google" ? [env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET] : [env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET];
  return id && secret ? { id, secret } : null;
};

export const isProvider = (v: string): v is Provider => v === "google" || v === "github";

export const providers = (env: Env) => json({ google: !!keys(env, "google"), github: !!keys(env, "github") });

/** Only ever a page of this site. */
function pageOf(to: string | null, origin: string) {
  try {
    const url = new URL(to ?? "/", origin);
    return url.origin === origin && !url.pathname.startsWith("/api/") ? url.pathname + url.search + url.hash : "/";
  } catch {
    return "/";
  }
}

const away = (location: string, cookies: string[] = []) => {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers });
};

const endFlow = `${FLOW}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

function back(origin: string, to: string, why?: string, cookies: string[] = []) {
  const url = new URL(to, origin);
  if (why) url.searchParams.set("signin", why);
  return away(url.pathname + url.search + url.hash, [endFlow, ...cookies]);
}

/** Step one: remember where the person was and send them to Google or GitHub. */
export async function login(url: URL, env: Env, provider: Provider) {
  const to = pageOf(url.searchParams.get("to"), url.origin);
  const k = keys(env, provider);
  if (!k) return back(url.origin, to, "unavailable");

  const state = token(), verifier = token();
  const ask = new URL(provider === "google" ? "https://accounts.google.com/o/oauth2/v2/auth" : "https://github.com/login/oauth/authorize");
  ask.search = new URLSearchParams({
    client_id: k.id,
    redirect_uri: `${url.origin}/api/auth/callback/${provider}`,
    response_type: "code",
    scope: provider === "google" ? "openid email profile" : "read:user user:email",
    state,
    code_challenge: base64url(await sha256(verifier)),
    code_challenge_method: "S256",
    ...(provider === "google" ? { prompt: "select_account" } : {}),
  }).toString();
  return away(ask.href, [`${FLOW}=${[provider, state, verifier, encodeURIComponent(to)].join(".")}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`]);
}

async function profileFrom(provider: Provider, k: { id: string; secret: string }, code: string, verifier: string, origin: string): Promise<Profile> {
  const get = async <T>(address: string, init?: RequestInit) => {
    const res = await fetch(address, { ...init, headers: { Accept: "application/json", "User-Agent": "quarry-ui", ...init?.headers }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`${new URL(address).host} answered ${res.status}`);
    return (await res.json()) as T;
  };
  const { access_token } = await get<{ access_token?: string }>(provider === "google" ? "https://oauth2.googleapis.com/token" : "https://github.com/login/oauth/access_token", {
    method: "POST",
    body: new URLSearchParams({ client_id: k.id, client_secret: k.secret, code, code_verifier: verifier, grant_type: "authorization_code", redirect_uri: `${origin}/api/auth/callback/${provider}` }),
  });
  if (!access_token) throw new Error(`${provider} gave no token`);
  const auth = { headers: { Authorization: `Bearer ${access_token}` } };

  if (provider === "google") {
    const u = await get<{ sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string }>("https://openidconnect.googleapis.com/v1/userinfo", auth);
    return { subject: u.sub, email: u.email_verified ? (u.email ?? null) : null, name: u.name ?? null, avatar: u.picture ?? null };
  }
  const [u, emails] = await Promise.all([
    get<{ id: number; login: string; name?: string; avatar_url?: string }>("https://api.github.com/user", auth),
    get<{ email: string; primary: boolean; verified: boolean }[]>("https://api.github.com/user/emails", auth),
  ]);
  return { subject: String(u.id), email: emails.find((e) => e.primary && e.verified)?.email ?? null, name: u.name || u.login, avatar: u.avatar_url ?? null };
}

/** Finds the account for this sign in. The same verified email with the other provider is the same person. */
async function accountFor(db: D1Database, provider: Provider, p: Profile) {
  const known = await db.prepare("SELECT user_id FROM identities WHERE provider = ? AND subject = ?").bind(provider, p.subject).first<string>("user_id");
  if (known) {
    await db.prepare("UPDATE users SET name = ?, avatar = ? WHERE id = ?").bind(p.name, p.avatar, known).run();
    return known;
  }
  const fresh = crypto.randomUUID();
  const owner = p.email ? "(SELECT id FROM users WHERE email = ?3)" : "?3";
  await db.batch([
    db.prepare("INSERT INTO users (id, email, name, avatar) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(fresh, p.email, p.name, p.avatar),
    db.prepare(`INSERT INTO identities (provider, subject, user_id) VALUES (?1, ?2, ${owner}) ON CONFLICT DO NOTHING`).bind(provider, p.subject, p.email ?? fresh),
  ]);
  const id = await db.prepare("SELECT user_id FROM identities WHERE provider = ? AND subject = ?").bind(provider, p.subject).first<string>("user_id");
  if (!id) throw new Error("The account was not saved");
  return id;
}

/** Step two: Google or GitHub sent the person back. */
export async function callback(request: Request, url: URL, env: Env, provider: Provider) {
  const [p, state, verifier, to] = (cookie(request, FLOW) ?? "").split(".");
  let page = "/";
  try {
    page = pageOf(decodeURIComponent(to ?? "/"), url.origin);
  } catch {}
  const k = keys(env, provider), code = url.searchParams.get("code");
  if (url.searchParams.get("error") === "access_denied") return back(url.origin, page);
  if (!k || !code || p !== provider || !state || state !== url.searchParams.get("state")) return back(url.origin, page, "failed");

  try {
    const user = await accountFor(env.DB, provider, await profileFrom(provider, k, code, verifier, url.origin));
    const secret = token(), age = DAYS * 86400, now = Math.floor(Date.now() / 1000);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
      env.DB.prepare("INSERT INTO sessions (id, user_id, provider, expires_at) VALUES (?, ?, ?, ?)").bind(await hash(secret), user, provider, now + age),
    ]);
    return back(url.origin, page, undefined, [`${SESSION}=${secret}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`, `${HINT}=1; Path=/; Max-Age=${age}; Secure; SameSite=Lax`]);
  } catch (e) {
    console.error("sign in failed", provider, e instanceof Error ? e.message : e);
    return back(url.origin, page, "failed");
  }
}

export async function person(request: Request, env: Env): Promise<Person | null> {
  const secret = cookie(request, SESSION);
  if (!secret) return null;
  return env.DB.prepare("SELECT u.id, u.email, u.name, u.avatar, s.provider FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > unixepoch()")
    .bind(await hash(secret))
    .first<Person>();
}

const gone = [`${SESSION}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, `${HINT}=; Path=/; Max-Age=0; Secure; SameSite=Lax`];
export const forget = (body: unknown, status = 200) => {
  const res = json(body, status);
  for (const c of gone) res.headers.append("Set-Cookie", c);
  return res;
};

export async function logout(request: Request, env: Env) {
  const secret = cookie(request, SESSION);
  if (secret) await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(await hash(secret)).run();
  return forget({ ok: true });
}
