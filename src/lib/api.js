import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./auth";

/**
 * The site's data lives on the server (netlify/functions/data.mts and submit.mts, stored in
 * Netlify Blobs). Programs and events are public; enrollment requests and messages are for
 * the admin only. The API below keeps the json-server style the pages were written for
 * (GET with filters/sort/limit, POST, PATCH, DELETE): the server returns a whole collection
 * and the filtering happens here.
 */

const EVT = "ahc-db-change";

/** Parse "/programs/3?active=true&_sort=date" → { c, id, params } */
function parse(path) {
  const [p, qs = ""] = path.split("?");
  const [, c, id] = p.split("/");
  return { c, id: id === undefined ? undefined : Number(id), params: new URLSearchParams(qs) };
}

// json-server-style query: field=value, field_gte, field_lte, field_ne, _sort, _order, _limit
function query(rows, params) {
  let out = rows;
  for (const [k, v] of params) {
    if (k.startsWith("_")) continue;
    const m = k.match(/^(.*)_(gte|lte|ne)$/);
    const field = m ? m[1] : k;
    const op = m?.[2];
    out = out.filter((r) => {
      const val = String(r[field]);
      if (op === "gte") return val >= v;
      if (op === "lte") return val <= v;
      if (op === "ne") return val !== v;
      return val === v;
    });
  }
  const sort = params.get("_sort");
  if (sort) {
    const dir = params.get("_order") === "desc" ? -1 : 1;
    out = out.toSorted((a, b) => (a[sort] > b[sort] ? dir : a[sort] < b[sort] ? -dir : 0));
  }
  const limit = Number(params.get("_limit"));
  return limit > 0 ? out.slice(0, limit) : out;
}

/** Tells every useResource on the page showing collection `c` to reload. */
const changed = (c) => {
  window.dispatchEvent(new CustomEvent(EVT, { detail: c }));
  // A request's status changes a program's "seats left".
  if (c === "enrollments") window.dispatchEvent(new CustomEvent(EVT, { detail: "programs" }));
};

export const api = {
  async get(path) {
    const { c, id, params } = parse(path);
    if (id !== undefined) return apiFetch(`/api/${c}/${id}`);
    return query(await apiFetch(`/api/${c}`), params);
  },
  async post(path, body) {
    const { c } = parse(path);
    const row = await apiFetch(`/api/${c}`, { method: "POST", body });
    changed(c);
    return row;
  },
  async patch(path, body) {
    const { c, id } = parse(path);
    const row = await apiFetch(`/api/${c}/${id}`, { method: "PATCH", body });
    changed(c);
    return row;
  },
  async del(path) {
    const { c, id } = parse(path);
    await apiFetch(`/api/${c}/${id}`, { method: "DELETE" });
    changed(c);
    return null;
  },
};

/** Visitor forms: saved on the server for the admin (no sign-in needed). */
export const submitEnrollment = (fields) => apiFetch("/api/submit/enrollment", { method: "POST", body: fields });
export const submitMessage = (fields) => apiFetch("/api/submit/message", { method: "POST", body: fields });

/** Fetch a resource and expose { data, loading, error, reload }. Refreshes when that collection changes. */
export function useResource(path) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  const load = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, loading: s.data === null, error: null }));
    try {
      const data = await api.get(path);
      setState({ data, loading: false, error: null });
    } catch (error) {
      setState({ data: null, loading: false, error });
    }
  }, [path]);

  useEffect(() => {
    load();
    const c = parse(path || "").c;
    const onChange = (e) => e.detail === c && load();
    window.addEventListener(EVT, onChange);
    return () => window.removeEventListener(EVT, onChange);
  }, [load, path]);

  return { ...state, reload: load };
}

/** Seats left = capacity minus requests marked "enrolled" (the server counts them). */
export function seatsLeft(program) {
  if (!program?.capacity) return null;
  return Math.max(0, program.capacity - (program.enrolled ?? 0));
}
