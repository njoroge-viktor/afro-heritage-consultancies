/**
 * Programs, events, enrollment requests and messages, stored in Netlify Blobs: one blob
 * per record, keyed "<collection>/<id>". The first time the data is used, the stores are
 * filled from public/db.json (the site's original data), so nothing is lost in the move.
 */
import type { Context } from "@netlify/functions";
import seed from "../../public/db.json";
import { store } from "./server.mts";

export type Collection = "programs" | "events" | "enrollments" | "messages";
export const COLLECTIONS: Collection[] = ["programs", "events", "enrollments", "messages"];
export type Row = { id: number; [key: string]: unknown };

const data = (context: Context) => store("data", context);

/**
 * New ids are numbers like the seeded ones (other records refer to programs and events by
 * number). Time-based with a random tail, so no shared counter is needed.
 */
export const newId = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

async function ensureSeeded(context: Context) {
  const s = data(context);
  if (await s.get("meta/seeded")) return;
  // Records first (each only if missing), then the marker, so a second request in the
  // meantime can only repeat the same harmless writes.
  await Promise.all(
    COLLECTIONS.flatMap((c) => ((seed as Record<string, Row[]>)[c] ?? []).map((r) => s.setJSON(`${c}/${r.id}`, r, { onlyIfNew: true }))),
  );
  await s.set("meta/seeded", new Date().toISOString(), { onlyIfNew: true });
}

export async function listRows(context: Context, c: Collection): Promise<Row[]> {
  await ensureSeeded(context);
  const s = data(context);
  const { blobs } = await s.list({ prefix: `${c}/` });
  const rows = (await Promise.all(blobs.map((b) => s.get(b.key, { type: "json" })))) as (Row | null)[];
  return rows.filter((r): r is Row => !!r).toSorted((a, b) => a.id - b.id);
}

export async function getRow(context: Context, c: Collection, id: number) {
  await ensureSeeded(context);
  return (await data(context).get(`${c}/${id}`, { type: "json" })) as Row | null;
}

export const putRow = (context: Context, c: Collection, row: Row) => data(context).setJSON(`${c}/${row.id}`, row);
export const deleteRow = (context: Context, c: Collection, id: number) => data(context).delete(`${c}/${id}`);
