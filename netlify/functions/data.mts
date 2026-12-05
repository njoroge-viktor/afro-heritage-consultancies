/**
 * The site's data.
 *   GET    /api/programs, /api/events          anyone (programs include an `enrolled` count)
 *   GET    /api/enrollments, /api/messages     admin
 *   GET    /api/<collection>/:id               same rules as the list
 *   POST   /api/<collection>                   admin (visitors use /api/submit/*)
 *   PATCH  /api/<collection>/:id               admin
 *   DELETE /api/<collection>/:id               admin
 */
import type { Config } from "@netlify/functions";
import { COLLECTIONS, type Collection, type Row, deleteRow, getRow, listRows, newId, putRow } from "../lib/data.mts";
import { HttpError, assertSameOrigin, handler, json, readJson, requireAdmin } from "../lib/server.mts";

const PUBLIC = new Set<Collection>(["programs", "events"]);

/** Admin edits may change any field except the id; image addresses must be site paths or https. */
function clean(body: Record<string, unknown>) {
  const { id: _id, enrolled: _enrolled, ...rest } = body;
  if (typeof rest.image === "string" && rest.image && !/^(\/(?!\/)|https:\/\/)/.test(rest.image)) throw new HttpError(400, "Use a site path like /images/flyer.jpg, or an https:// address.");
  return rest;
}

/** Programs with the number of requests marked "enrolled", for "seats left". */
async function programsWithCounts(context: Parameters<typeof listRows>[0]) {
  const [programs, enrollments] = await Promise.all([listRows(context, "programs"), listRows(context, "enrollments")]);
  return programs.map((p) => ({ ...p, enrolled: enrollments.filter((e) => e.programId === p.id && e.status === "enrolled").length }));
}

export default handler(async (req, context) => {
  const [, , c, rawId] = new URL(req.url).pathname.split("/");
  const collection = c as Collection;
  if (!COLLECTIONS.includes(collection)) throw new HttpError(404, "Not found.");
  const id = rawId === undefined ? undefined : Number(rawId);
  if (rawId !== undefined && !Number.isSafeInteger(id)) throw new HttpError(404, "Not found.");

  if (req.method === "GET") {
    if (!PUBLIC.has(collection)) await requireAdmin(context);
    if (id === undefined) {
      const rows = collection === "programs" ? await programsWithCounts(context) : await listRows(context, collection);
      return json(rows, 200, PUBLIC.has(collection) ? { "Cache-Control": "no-cache" } : {});
    }
    const row = collection === "programs" ? (await programsWithCounts(context)).find((p) => p.id === id) : await getRow(context, collection, id);
    if (!row) throw new HttpError(404, "Not found.");
    return json(row);
  }

  assertSameOrigin(req);
  await requireAdmin(context);
  const now = new Date().toISOString();

  if (req.method === "POST") {
    if (id !== undefined) throw new HttpError(405, "Use PATCH to change a record.");
    const row: Row = { ...clean(await readJson(req)), id: newId() };
    if (collection === "enrollments") Object.assign(row, { status: row.status ?? "new", createdAt: row.createdAt ?? now, updatedAt: now });
    await putRow(context, collection, row);
    return json(row, 201);
  }

  if (id === undefined) throw new HttpError(405, "Name the record to change.");
  const existing = await getRow(context, collection, id);
  if (!existing) throw new HttpError(404, "That record no longer exists.");
  if (req.method === "PATCH") {
    const row: Row = { ...existing, ...clean(await readJson(req)), id };
    await putRow(context, collection, row);
    return json(row);
  }
  await deleteRow(context, collection, id); // DELETE
  return json({ ok: true });
});

// Paths are written out: Netlify reads this config without running the code.
export const config: Config = {
  path: [
    "/api/programs", "/api/programs/:id", "/api/events", "/api/events/:id",
    "/api/enrollments", "/api/enrollments/:id", "/api/messages", "/api/messages/:id",
  ],
  method: ["GET", "POST", "PATCH", "DELETE"],
};
