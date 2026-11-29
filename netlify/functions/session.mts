/**
 * The signed-in account.
 *   GET   /api/me           → { user } (user is null when signed out)
 *   PATCH /api/me { name }  → update the display name
 */
import type { Config } from "@netlify/functions";
import { HttpError, assertSameOrigin, handler, json, publicUser, readJson, requireUser, sessionUser, store, text } from "../lib/server.mts";

export default handler(async (req, context) => {
  if (req.method === "GET") {
    const user = await sessionUser(context).catch((e) => {
      // Sign-in not configured yet: the site still works, everyone is signed out.
      if (e instanceof HttpError && e.status === 503) return null;
      throw e;
    });
    return json({ user: user && publicUser(user) });
  }
  assertSameOrigin(req);
  const user = await requireUser(context);
  const name = text((await readJson(req)).name, 80);
  if (!name) throw new HttpError(400, "Enter your name.");
  const updated = { ...user, name };
  await store("users", context).setJSON(`users/${user.id}`, updated);
  return json({ user: publicUser(updated) });
});

export const config: Config = { path: "/api/me", method: ["GET", "PATCH"] };
