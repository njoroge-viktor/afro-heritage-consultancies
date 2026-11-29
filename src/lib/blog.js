import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./auth";

/** Blog posts from the server (netlify/functions/posts.mts). */
export function usePosts({ all = false } = {}) {
  const [state, setState] = useState({ posts: null, error: null });
  const load = useCallback(() => {
    apiFetch(`/api/posts${all ? "?all=1" : ""}`).then(
      (d) => setState({ posts: d.posts, error: null }),
      (error) => setState({ posts: null, error }),
    );
  }, [all]);
  useEffect(() => load(), [load]);
  return { ...state, reload: load };
}

export function usePost(slug) {
  const [state, setState] = useState({ post: null, error: null, loading: true });
  useEffect(() => {
    let live = true;
    apiFetch(`/api/posts/${encodeURIComponent(slug)}`).then(
      (d) => live && setState({ post: d.post, error: null, loading: false }),
      (error) => live && setState({ post: null, error, loading: false }),
    );
    return () => {
      live = false;
    };
  }, [slug]);
  return state;
}

export const savePost = (post, slug) =>
  apiFetch(slug ? `/api/posts/${encodeURIComponent(slug)}` : "/api/posts", { method: slug ? "PUT" : "POST", body: post }).then((d) => d.post);
export const deletePost = (slug) => apiFetch(`/api/posts/${encodeURIComponent(slug)}`, { method: "DELETE" });

const MAX_SIDE = 1600;

/**
 * Shrinks a photo to at most 1600 px wide and re-encodes it as WebP (JPEG where the
 * browser can't write WebP), then uploads it. Returns the image's URL.
 */
export async function uploadImage(file) {
  if (!/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/.test(file.type)) throw new Error("Choose a photo (JPEG, PNG or WebP).");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That image couldn't be opened. Try a JPEG or PNG.");
  });
  const scale = Math.min(1, MAX_SIDE / bitmap.width);
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.82 });
  if (blob.type !== "image/webp") blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 }); // Safari can't write WebP
  if (blob.size > 4 * 1024 * 1024) throw new Error("That image is still too large after shrinking it. Try a smaller photo.");
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("That image couldn't be read."));
    reader.readAsDataURL(blob);
  });
  return (await apiFetch("/api/blog-images", { method: "POST", body: { type: blob.type, data } })).url;
}

/** About how long a post takes to read, at 220 words a minute. */
export const readingTime = (text = "") => Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

export const postDate = (iso) => (iso ? new Date(iso).toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric" }) : "");
