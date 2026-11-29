/**
 * Blog posts.
 *   GET    /api/posts            → { posts } published posts, newest first, without bodies
 *                                  (the admin gets drafts too with ?all=1)
 *   GET    /api/posts/:slug      → { post }
 *   POST   /api/posts            → create (admin)
 *   PUT    /api/posts/:slug      → update (admin)
 *   DELETE /api/posts/:slug      → delete, with the images it uses (admin)
 *
 * A post body is plain text with a little Markdown (headings, lists, quotes, bold,
 * italic, links and images): the site renders it as React elements, never as HTML.
 */
import type { Config, Context } from "@netlify/functions";
import { HttpError, assertSameOrigin, handler, json, readJson, requireAdmin, sessionUser, store, text } from "../lib/server.mts";

interface Post {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  cover: { url: string; alt: string } | null;
  tags: string[];
  status: "draft" | "published";
  author: string;
  images: string[];
  publishedAt: string | null;
  updatedAt: string;
}

const IMAGE_URL = /^\/api\/blog-images\/[a-f0-9-]{36}\.(?:webp|jpg|png)$/;

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "post";

/** Validates and normalises the editable fields of a post. */
function fields(body: Record<string, unknown>) {
  const title = text(body.title, 140);
  const excerpt = text(body.excerpt, 300);
  const content = typeof body.body === "string" ? body.body.slice(0, 50_000) : "";
  const status = body.status === "published" ? "published" : "draft";
  const tags = Array.isArray(body.tags) ? [...new Set(body.tags.map((t) => text(t, 30)).filter(Boolean))].slice(0, 6) : [];
  const c = body.cover as { url?: unknown; alt?: unknown } | null | undefined;
  const cover = c && typeof c.url === "string" && IMAGE_URL.test(c.url) ? { url: c.url, alt: text(c.alt, 200) } : null;
  if (title.length < 3) throw new HttpError(400, "Give the post a title (at least 3 characters).");
  if (!content.trim()) throw new HttpError(400, "Write the post before saving it.");
  if (cover && !cover.alt) throw new HttpError(400, "Describe the cover image (alt text) for readers who can't see it.");
  // Every image the post uses, so deleting the post can delete them too.
  const images = [...new Set([...(content.match(/\/api\/blog-images\/[a-f0-9-]{36}\.(?:webp|jpg|png)/g) ?? []), ...(cover ? [cover.url] : [])])];
  return { title, excerpt, body: content, status, tags, cover, images } as const;
}

const summary = ({ body: _body, images: _images, ...post }: Post) => post;

async function allPosts(context: Context) {
  const posts = store("posts", context);
  const { blobs } = await posts.list();
  const list = (await Promise.all(blobs.map((b) => posts.get(b.key, { type: "json" })))) as (Post | null)[];
  return list.filter((p): p is Post => !!p);
}

const newestFirst = (a: Post, b: Post) => (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt);

export default handler(async (req, context) => {
  const posts = store("posts", context);
  const slug = context.params.slug;

  if (req.method === "GET") {
    const viewer = await sessionUser(context).catch(() => null);
    const isAdmin = viewer?.role === "admin";
    if (!slug) {
      const wantAll = isAdmin && new URL(req.url).searchParams.get("all") === "1";
      const list = (await allPosts(context)).filter((p) => wantAll || p.status === "published").toSorted(newestFirst);
      return json({ posts: list.map(summary) }, 200, { "Cache-Control": "no-cache" });
    }
    const post = (await posts.get(slug, { type: "json" })) as Post | null;
    if (!post || (post.status !== "published" && !isAdmin)) throw new HttpError(404, "That post doesn't exist or isn't published yet.");
    return json({ post }, 200, { "Cache-Control": "no-cache" });
  }

  assertSameOrigin(req);
  const admin = await requireAdmin(context);
  const now = new Date().toISOString();

  if (req.method === "POST") {
    const f = fields(await readJson(req));
    const base = slugify(f.title);
    // Find a free slug: "my-post", then "my-post-2", "my-post-3"…
    for (let n = 1; n <= 50; n++) {
      const candidate = n === 1 ? base : `${base}-${n}`;
      const post: Post = { ...f, slug: candidate, author: admin.name, publishedAt: f.status === "published" ? now : null, updatedAt: now };
      const { modified } = await posts.setJSON(candidate, post, { onlyIfNew: true });
      if (modified) return json({ post }, 201);
    }
    throw new HttpError(409, "Too many posts share this title. Change the title a little.");
  }

  const existing = slug ? ((await posts.get(slug, { type: "json" })) as Post | null) : null;
  if (!existing) throw new HttpError(404, "That post no longer exists.");

  if (req.method === "PUT") {
    const f = fields(await readJson(req));
    const post: Post = {
      ...existing, ...f,
      publishedAt: f.status === "published" ? (existing.publishedAt ?? now) : null,
      updatedAt: now,
    };
    await posts.setJSON(existing.slug, post);
    // Images removed from the post are deleted.
    const images = store("blog-images", context);
    await Promise.all(existing.images.filter((u) => !post.images.includes(u)).map((u) => images.delete(u.split("/").pop()!)));
    return json({ post });
  }

  // DELETE
  const images = store("blog-images", context);
  await Promise.all(existing.images.map((u) => images.delete(u.split("/").pop()!)));
  await posts.delete(existing.slug);
  return json({ ok: true });
});

export const config: Config = { path: ["/api/posts", "/api/posts/:slug"], method: ["GET", "POST", "PUT", "DELETE"] };
