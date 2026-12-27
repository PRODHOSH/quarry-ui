export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  WRITES: RateLimit;
  READS: RateLimit;
  PROMPT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}

export const json = (body: unknown, status = 200, headers: HeadersInit = {}) => {
  const h = new Headers(headers);
  h.set("Content-Type", "application/json; charset=utf-8");
  if (!h.has("Cache-Control")) h.set("Cache-Control", "no-store");
  h.set("X-Content-Type-Options", "nosniff");
  return new Response(JSON.stringify(body), { status, headers: h });
};

/** One line of JSON per event, so the log can be searched and counted by name. Never put anything about a person in it. */
export const log = (event: string, error: unknown, more: Record<string, string> = {}) =>
  console.error(JSON.stringify({ event, ...more, error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack?.slice(0, 1200) : undefined }));

/** Whether this visitor may go on. If the limiter itself is away, the answer is yes. */
export async function allowed(limiter: RateLimit, request: Request) {
  try {
    return (await limiter.limit({ key: request.headers.get("CF-Connecting-IP") ?? "unknown" })).success;
  } catch (e) {
    log("limiter", e);
    return true;
  }
}

export const cookie = (request: Request, name: string) =>
  request.headers
    .get("Cookie")
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/** The body as an object, or null when it is missing, broken or far too big. */
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("Content-Length") ?? 0) > 4096) return null;
  try {
    const text = await request.text();
    const body = text.length <= 4096 ? JSON.parse(text) : null;
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

const bytes = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const base64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const sha256 = (v: string) => crypto.subtle.digest("SHA-256", bytes.encode(v));
export const hash = async (v: string) => hex(await sha256(v));
export const token = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

export async function hmac(secret: string, v: string) {
  const key = await crypto.subtle.importKey("raw", bytes.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, bytes.encode(v)));
}

export function same(a: string, b: string) {
  const x = bytes.encode(a), y = bytes.encode(b);
  return x.byteLength === y.byteLength && crypto.subtle.timingSafeEqual(x, y);
}
