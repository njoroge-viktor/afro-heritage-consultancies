/**
 * Shared server code for the Netlify Functions in netlify/functions/.
 *
 * Accounts and blog posts live in Netlify Blobs. Sign-in is our own: passwords are
 * hashed with scrypt and the session is a signed, HttpOnly cookie. Netlify Identity
 * is not used, so the sign-in can be swapped later (e.g. for Netlify DB, Supabase,
 * passkeys or a hosted provider) without changing the pages much.
 *
 * Environment variables (Netlify → Site configuration → Environment variables,
 * scope must include Functions):
 *   AUTH_SECRET     at least 32 random characters; signs the session cookies
 *   ADMIN_EMAIL     the admin's email address
 *   ADMIN_PASSWORD  the admin's first password (10+ characters). Used once: the
 *                   first sign-in with these details creates the admin account.
 */
import { getStore } from "@netlify/blobs";
import type { Context } from "@netlify/functions";
import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual, randomUUID, createHash } from "node:crypto";

export type Role = "admin" | "member";
export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
}
export type PublicUser = Omit<User, "passwordHash">;

export const SESSION_COOKIE = "__Host-ahc_session";
const SESSION_DAYS = 14;

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** JSON response. Function responses don't get the site's static headers, so set them here. */
export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin", ...headers },
  });
}

/** Wraps a handler: HttpErrors become JSON errors; anything else is logged and hidden. */
export function handler(fn: (req: Request, context: Context) => Promise<Response>) {
  return async (req: Request, context: Context) => {
    try {
      return await fn(req, context);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: "Something went wrong on our side. Please try again." }, 500);
    }
  };
}

/**
 * A Blobs store. Blobs stores are shared by every deploy, so deploy previews,
 * branch deploys and local development get their own store and never read or
 * overwrite the live site's accounts and posts.
 */
export function store(name: string, context: Context) {
  const deploy = context.deploy?.context || "dev";
  return getStore({ name: deploy === "production" ? name : `${name}-${deploy}`, consistency: "strong" });
}

/** Rejects state-changing requests sent from other sites (CSRF), using Fetch Metadata and Origin. */
export function assertSameOrigin(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") throw new HttpError(403, "This request must come from the AHC website.");
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) throw new HttpError(403, "This request must come from the AHC website.");
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  if (!req.headers.get("content-type")?.includes("application/json")) throw new HttpError(415, "Send the data as JSON.");
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new HttpError(400, "The request couldn't be read.");
  }
}

export const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/* ---------- passwords ---------- */

const scrypt = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scryptCallback(password.normalize("NFKC"), salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => (err ? reject(err) : resolve(key))),
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await scrypt(password, salt)).toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [kind, salt, key] = stored.split("$");
  if (kind !== "scrypt" || !salt || !key) return false;
  const expected = Buffer.from(key, "base64");
  const actual = await scrypt(password, Buffer.from(salt, "base64"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Compares two strings in constant time (for the admin bootstrap password). */
export function sameSecret(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/* ---------- sessions ---------- */

function secret() {
  const s = Netlify.env.get("AUTH_SECRET");
  if (!s || s.length < 32) {
    console.error("AUTH_SECRET is missing or shorter than 32 characters.");
    throw new HttpError(503, "Sign-in isn't set up on this site yet.");
  }
  return s;
}

/** Throws a clear error before any account is created or checked if sign-in isn't configured. */
export const assertAuthConfigured = () => void secret();

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function startSession(context: Context, user: User) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const payload = Buffer.from(JSON.stringify({ uid: user.id, exp })).toString("base64url");
  context.cookies.set({
    name: SESSION_COOKIE,
    value: `${payload}.${sign(payload)}`,
    path: "/",
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    expires: new Date(exp),
  });
}

export function endSession(context: Context) {
  // A __Host- cookie can only be replaced by one set with Secure and Path=/, so expire it that way.
  context.cookies.set({ name: SESSION_COOKIE, value: "", path: "/", httpOnly: true, secure: true, sameSite: "Lax", expires: new Date(0) });
}

/** The signed-in user, or null. */
export async function sessionUser(context: Context): Promise<User | null> {
  const cookie = context.cookies.get(SESSION_COOKIE);
  if (!cookie) return null;
  const [payload, sig] = cookie.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  let data: { uid?: string; exp?: number };
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch {
    return null;
  }
  if (!data.uid || !data.exp || data.exp < Date.now()) return null;
  return (await store("users", context).get(`users/${data.uid}`, { type: "json" })) as User | null;
}

export async function requireUser(context: Context) {
  const user = await sessionUser(context);
  if (!user) throw new HttpError(401, "Sign in to continue.");
  return user;
}

export async function requireAdmin(context: Context) {
  const user = await requireUser(context);
  if (user.role !== "admin") throw new HttpError(403, "Only the AHC admin can do this.");
  return user;
}

/* ---------- users ---------- */

export const publicUser = ({ passwordHash: _hash, ...user }: User): PublicUser => user;
export const normalEmail = (email: string) => email.trim().toLowerCase();

export async function findUserByEmail(context: Context, email: string) {
  const users = store("users", context);
  const id = await users.get(`emails/${normalEmail(email)}`);
  return id ? ((await users.get(`users/${id}`, { type: "json" })) as User | null) : null;
}

/** Creates a user; fails if the email is already registered. */
export async function createUser(context: Context, fields: { email: string; name: string; role: Role; password: string }) {
  const users = store("users", context);
  const email = normalEmail(fields.email);
  const id = randomUUID();
  const { modified } = await users.set(`emails/${email}`, id, { onlyIfNew: true });
  if (!modified) throw new HttpError(409, "An account with this email already exists. Sign in instead.");
  const user: User = { id, email, name: fields.name, role: fields.role, passwordHash: await hashPassword(fields.password), createdAt: new Date().toISOString() };
  await users.setJSON(`users/${id}`, user);
  return user;
}

export const isAdminEmail = (email: string) => {
  const admin = Netlify.env.get("ADMIN_EMAIL");
  return !!admin && normalEmail(admin) === normalEmail(email);
};
