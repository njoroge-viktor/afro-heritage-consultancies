/**
 * Sign up, sign in and sign out.
 *   POST /api/auth/signup  { name, email, password }  → new member account, signed in
 *   POST /api/auth/login   { email, password }        → signed in
 *   POST /api/auth/logout                             → signed out
 * Rate-limited per visitor to slow down password guessing.
 */
import type { Config, Context } from "@netlify/functions";
import {
  HttpError, assertAuthConfigured, assertSameOrigin, createUser, endSession, findUserByEmail, handler, isAdminEmail, json,
  publicUser, readJson, sameSecret, startSession, text, verifyPassword,
} from "../lib/server.mts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WRONG = "That email and password don't match an account.";

async function signup(req: Request, context: Context) {
  const body = await readJson(req);
  const name = text(body.name, 80);
  const email = text(body.email, 254);
  const password = typeof body.password === "string" ? body.password : "";
  if (!name) throw new HttpError(400, "Enter your name.");
  if (!EMAIL.test(email)) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 10 || password.length > 200) throw new HttpError(400, "Use a password of at least 10 characters.");
  // The admin account is created by signing in with ADMIN_EMAIL / ADMIN_PASSWORD, never by sign-up.
  if (isAdminEmail(email)) throw new HttpError(409, "This email is reserved. Sign in instead.");
  const user = await createUser(context, { email, name, role: "member", password });
  startSession(context, user);
  return json({ user: publicUser(user) }, 201);
}

async function login(req: Request, context: Context) {
  const body = await readJson(req);
  const email = text(body.email, 254);
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  if (!email || !password) throw new HttpError(400, "Enter your email and password.");
  let user = await findUserByEmail(context, email);
  if (!user && isAdminEmail(email)) {
    // First admin sign-in: create the admin account from the environment variables.
    const initial = Netlify.env.get("ADMIN_PASSWORD") ?? "";
    if (initial.length < 10) {
      console.error("ADMIN_PASSWORD is missing or shorter than 10 characters.");
      throw new HttpError(503, "The admin account isn't set up yet.");
    }
    if (!sameSecret(password, initial)) throw new HttpError(401, WRONG);
    user = await createUser(context, { email, name: "AHC Admin", role: "admin", password });
  } else if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, WRONG);
  }
  startSession(context, user);
  return json({ user: publicUser(user) });
}

export default handler(async (req, context) => {
  if (req.method !== "POST") throw new HttpError(405, "Use POST.");
  assertSameOrigin(req);
  assertAuthConfigured();
  const action = new URL(req.url).pathname.split("/").pop();
  if (action === "signup") return signup(req, context);
  if (action === "login") return login(req, context);
  endSession(context);
  return json({ user: null });
});

export const config: Config = {
  path: ["/api/auth/signup", "/api/auth/login", "/api/auth/logout"],
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
