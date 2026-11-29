/**
 * Member list for the admin.
 *   GET    /api/members      → { members } (newest first)
 *   DELETE /api/members/:id  → remove a member account (not admins)
 */
import type { Config } from "@netlify/functions";
import { HttpError, assertSameOrigin, handler, json, publicUser, requireAdmin, store, type User } from "../lib/server.mts";

export default handler(async (req, context) => {
  await requireAdmin(context);
  const users = store("users", context);
  if (req.method === "GET") {
    const { blobs } = await users.list({ prefix: "users/" });
    const all = (await Promise.all(blobs.map((b) => users.get(b.key, { type: "json" })))) as (User | null)[];
    const members = all.filter((u): u is User => !!u).map(publicUser).toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
    return json({ members });
  }
  assertSameOrigin(req);
  const id = context.params.id;
  const user = id ? ((await users.get(`users/${id}`, { type: "json" })) as User | null) : null;
  if (!user) throw new HttpError(404, "That member no longer exists.");
  if (user.role === "admin") throw new HttpError(400, "Admin accounts can't be removed here.");
  await users.delete(`users/${user.id}`);
  await users.delete(`emails/${user.email}`);
  return json({ ok: true });
});

export const config: Config = { path: ["/api/members", "/api/members/:id"], method: ["GET", "DELETE"] };
