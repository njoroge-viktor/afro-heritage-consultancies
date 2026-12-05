/**
 * Visitor forms (no sign-in needed), rate-limited per visitor:
 *   POST /api/submit/enrollment  { name, phone, target: "p:<id>" | "e:<id>", learnerLevel?, message? }
 *   POST /api/submit/message     { name, phone?, email?, subject?, message }
 * Both have a hidden "website" field: people leave it empty, spam bots fill it in, and
 * those submissions are quietly dropped.
 */
import type { Config } from "@netlify/functions";
import { getRow, newId, putRow } from "../lib/data.mts";
import { HttpError, assertSameOrigin, handler, json, readJson, text } from "../lib/server.mts";

// Same rules as validPhone in src/lib/site.js.
const PHONE = (v: string) => /^(?:\+?254|0)(?:7|1)\d{8}$/.test(v.replace(/[\s()-]/g, "")) || /^\+\d{8,15}$/.test(v.replace(/[\s()-]/g, ""));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default handler(async (req, context) => {
  assertSameOrigin(req);
  const body = await readJson(req);
  if (text(body.website, 200)) return json({ ok: true }, 201); // spam trap
  const kind = new URL(req.url).pathname.split("/").pop();
  const now = new Date().toISOString();
  const name = text(body.name, 80);
  if (name.length < 2) throw new HttpError(400, "Please enter the full name.");

  if (kind === "enrollment") {
    const phone = text(body.phone, 30);
    if (!PHONE(phone)) throw new HttpError(400, "Enter a valid phone number, e.g. 0712 345 678 or +254 712 345 678.");
    const [k, raw] = text(body.target, 40).split(":");
    const event = k === "e" ? await getRow(context, "events", Number(raw)) : null;
    const program = k === "p" ? await getRow(context, "programs", Number(raw)) : event?.programId ? await getRow(context, "programs", Number(event.programId)) : null;
    if (!program && !event) throw new HttpError(400, "Choose a program or event.");
    const row = {
      id: newId(), name, phone,
      programId: program?.id ?? null, programTitle: (program?.title as string) ?? null,
      eventId: event?.id ?? null, eventTitle: (event?.title as string) ?? null,
      learnerLevel: text(body.learnerLevel, 80) || null, message: text(body.message, 2000),
      status: "new", notes: "", createdAt: now, updatedAt: now,
    };
    await putRow(context, "enrollments", row);
    return json({ ok: true }, 201);
  }

  if (kind === "message") {
    const phone = text(body.phone, 30);
    const email = text(body.email, 254);
    if (!PHONE(phone) && !EMAIL.test(email)) throw new HttpError(400, "Add a valid phone number or email so we can reply.");
    const message = text(body.message, 2000);
    if (message.length < 5) throw new HttpError(400, "Please write a short message.");
    await putRow(context, "messages", { id: newId(), name, phone, email, subject: text(body.subject, 80), message, status: "unread", createdAt: now });
    return json({ ok: true }, 201);
  }
  throw new HttpError(404, "Not found.");
});

export const config: Config = {
  path: ["/api/submit/enrollment", "/api/submit/message"],
  method: "POST",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
