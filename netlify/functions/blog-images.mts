/**
 * Images attached to blog posts.
 *   POST /api/blog-images        (admin) JSON { type, data } with the image base64-encoded
 *                                (WebP, JPEG or PNG, up to 4 MB) → { url }. The editor shrinks
 *                                photos to WebP first, so uploads are usually a few hundred KB.
 *   GET  /api/blog-images/:key   the image, cached for a year (keys never change)
 */
import type { Config } from "@netlify/functions";
import { randomUUID } from "node:crypto";
import { HttpError, assertSameOrigin, handler, json, readJson, requireAdmin, store } from "../lib/server.mts";

const MAX_BYTES = 4 * 1024 * 1024; // function request bodies are capped at ~4.5 MB of binary
const TYPES: Record<string, { ext: string; magic: (b: Uint8Array) => boolean }> = {
  "image/webp": { ext: "webp", magic: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP" },
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", magic: (b) => b[0] === 0x89 && ascii(b, 1, 4) === "PNG" },
};
const KEY = /^[a-f0-9-]{36}\.(webp|jpg|png)$/;
const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

export default handler(async (req, context) => {
  const images = store("blog-images", context);

  if (req.method === "GET") {
    const key = context.params.key;
    if (!key || !KEY.test(key)) throw new HttpError(404, "Image not found.");
    const entry = await images.getWithMetadata(key, { type: "arrayBuffer" });
    if (entry === null) throw new HttpError(404, "Image not found.");
    const type = String(entry.metadata.type);
    return new Response(entry.data, {
      headers: {
        "Content-Type": TYPES[type] ? type : "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  }

  assertSameOrigin(req);
  const admin = await requireAdmin(context);
  // The image comes as base64 inside JSON ({ type, data }): text bodies pass through every
  // Netlify environment unchanged, including the local emulator, which mangles binary bodies.
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > Math.ceil(MAX_BYTES / 3) * 4 + 1024) throw new HttpError(413, "That image is too large (4 MB at most).");
  const body = await readJson(req);
  const type = typeof body.type === "string" ? body.type : "";
  if (!TYPES[type]) throw new HttpError(415, "Upload a JPEG, PNG or WebP image.");
  if (typeof body.data !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)) throw new HttpError(400, "The image data couldn't be read.");
  const bytes = new Uint8Array(Buffer.from(body.data, "base64"));
  if (!bytes.length) throw new HttpError(400, "The image was empty.");
  if (bytes.length > MAX_BYTES) throw new HttpError(413, "That image is too large (4 MB at most).");
  if (!TYPES[type].magic(bytes)) throw new HttpError(415, "That file isn't the image type it says it is.");
  const key = `${randomUUID()}.${TYPES[type].ext}`;
  await images.set(key, bytes.buffer, { metadata: { type, uploadedBy: admin.id, uploadedAt: new Date().toISOString() } });
  return json({ url: `/api/blog-images/${key}` }, 201);
});

export const config: Config = { path: ["/api/blog-images", "/api/blog-images/:key"], method: ["GET", "POST"] };
