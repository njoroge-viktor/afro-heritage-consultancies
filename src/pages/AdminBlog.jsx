import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IcExternalLink, IcImage, IcPencil, IcPlus, IcTrash2, IcUpload } from "../components/icons";
import { Badge, Button, ErrorState, Field, Loading, Modal, cx, focusFirstInvalid, inputClass, useToast } from "../components/ui";
import { Markdown } from "../components/Markdown";
import { apiFetch } from "../lib/auth";
import { deletePost, postDate, savePost, uploadImage, usePosts } from "../lib/blog";

const EMPTY = { title: "", excerpt: "", tags: "", body: "", cover: null, status: "draft" };

/** A file picker button that uploads the chosen photo and reports the URL. */
function UploadButton({ label, onUploaded, variant = "outline" }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      onUploaded(await uploadImage(file));
    } catch (err) {
      toast({ tone: "error", title: "Photo not uploaded", desc: err.message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button variant={variant} size="sm" onClick={() => input.current.click()} disabled={busy}>
        {busy ? "Uploading photo…" : <><IcUpload /> {label}</>}
      </Button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/avif" onChange={pick} className="tw:hidden" aria-label={label} />
      <span className="tw:sr-only" role="status">{busy ? "Uploading photo" : ""}</span>
    </>
  );
}

function Editor({ initial, onDone }) {
  const toast = useToast();
  const [f, setF] = useState(() => (initial ? { ...initial, tags: (initial.tags ?? []).join(", ") } : EMPTY));
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const body = useRef(null);
  const statusName = useId();
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  /** Inserts text at the cursor in the body, then selects `select` (part of it) for typing over. */
  const insert = (text, select) => {
    const el = body.current;
    const start = el?.selectionStart ?? f.body.length;
    const before = f.body.slice(0, start);
    const pad = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const next = `${before}${pad}${text}\n\n${f.body.slice(el?.selectionEnd ?? start)}`;
    setF((s) => ({ ...s, body: next }));
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const at = before.length + pad.length + (select ? text.indexOf(select) : text.length);
      el.setSelectionRange(at, at + (select?.length ?? 0));
    });
  };

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.title.trim().length < 3) er.title = "Give the post a title (at least 3 characters).";
    if (!f.body.trim()) er.body = "Write the post before saving it.";
    if (f.cover && !f.cover.alt.trim()) er.coverAlt = "Describe the cover photo for readers who can't see it.";
    if (/!\[Describe this photo\]/.test(f.body)) er.body = "Replace “Describe this photo” with a short description of each photo.";
    setErrors(er);
    if (Object.keys(er).length) return focusFirstInvalid(e.currentTarget);
    setSaving(true);
    try {
      const post = await savePost({ ...f, tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean) }, initial?.slug);
      toast({ tone: "success", title: post.status === "published" ? "Post published" : "Draft saved", desc: post.title });
      onDone();
    } catch (err) {
      toast({ tone: "error", title: "Post not saved", desc: err.message });
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={save} aria-labelledby="editor-title" className="tw:space-y-5 tw:rounded-3xl tw:bg-surface tw:p-6 tw:ring-1 tw:ring-ink/10 tw:sm:p-8">
      <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3">
        <h2 id="editor-title" className="tw:text-2xl tw:font-semibold">{initial ? "Edit post" : "New post"}</h2>
        <Button variant="ghost" size="sm" onClick={onDone}>Back to all posts</Button>
      </div>
      <Field label="Title" htmlFor="post-title" required error={errors.title}>
        <input id="post-title" name="title" maxLength={140} value={f.title} onChange={set("title")} className={cx(inputClass, "tw:text-lg tw:font-semibold")} />
      </Field>
      <Field label="Summary" htmlFor="post-excerpt" hint="One or two sentences, shown under the title and on the blog page.">
        <textarea id="post-excerpt" name="excerpt" rows={2} maxLength={300} value={f.excerpt} onChange={set("excerpt")} className={inputClass} />
      </Field>
      <Field label="Topics" htmlFor="post-tags" hint="Up to 6, separated by commas, e.g. Tech Hub, Tuition">
        <input id="post-tags" name="tags" value={f.tags} onChange={set("tags")} className={inputClass} />
      </Field>

      <fieldset className="tw:space-y-3 tw:rounded-2xl tw:border tw:border-ink/15 tw:p-4">
        <legend className="tw:px-1 tw:text-sm tw:font-medium">Cover photo</legend>
        {f.cover ? (
          <div className="tw:grid tw:gap-4 tw:sm:grid-cols-[12rem_1fr]">
            <img src={f.cover.url} alt="" className="tw:aspect-[3/2] tw:w-full tw:rounded-xl tw:object-cover" />
            <div className="tw:space-y-3">
              <Field label="Describe the photo" htmlFor="cover-alt" required error={errors.coverAlt} hint="For readers who can't see it, e.g. “Learners at the Tech Hub building a website”.">
                <input id="cover-alt" maxLength={200} value={f.cover.alt} onChange={(e) => setF((s) => ({ ...s, cover: { ...s.cover, alt: e.target.value } }))} className={inputClass} />
              </Field>
              <div className="tw:flex tw:flex-wrap tw:gap-2">
                <UploadButton label="Replace photo" onUploaded={(url) => setF((s) => ({ ...s, cover: { url, alt: s.cover?.alt ?? "" } }))} />
                <Button variant="ghost" size="sm" onClick={() => setF((s) => ({ ...s, cover: null }))}>Remove cover</Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-3">
            <UploadButton label="Add a cover photo" onUploaded={(url) => setF((s) => ({ ...s, cover: { url, alt: "" } }))} />
            <p className="tw:text-sm tw:text-ink/70">Photos are resized for the web before they upload.</p>
          </div>
        )}
      </fieldset>

      <div className="tw:space-y-2">
        <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2">
          <label htmlFor="post-body" className="tw:text-sm tw:font-medium">Story <span className="tw:text-rust" aria-hidden="true">*</span></label>
          <div role="group" aria-label="Editor view" className="tw:flex tw:gap-1 tw:rounded-full tw:bg-ink/5 tw:p-1">
            {[[false, "Write"], [true, "Preview"]].map(([v, l]) => (
              <button key={l} type="button" aria-pressed={preview === v} onClick={() => setPreview(v)}
                className={cx("tw:rounded-full tw:px-3 tw:py-1 tw:text-sm tw:font-semibold", preview === v ? "tw:bg-ink tw:text-cream" : "tw:text-ink/75")}>{l}</button>
            ))}
          </div>
        </div>
        {preview ? (
          <div className="prose tw:min-h-64 tw:rounded-xl tw:border tw:border-ink/15 tw:p-5">{f.body.trim() ? <Markdown source={f.body} /> : <p>Nothing to preview yet.</p>}</div>
        ) : (
          <>
            <div className="tw:flex tw:flex-wrap tw:gap-2" role="group" aria-label="Insert">
              <UploadButton label="Add a photo" variant="sage" onUploaded={(url) => insert(`![Describe this photo](${url})`, "Describe this photo")} />
              <Button variant="ghost" size="sm" onClick={() => insert("## Heading", "Heading")}>Heading</Button>
              <Button variant="ghost" size="sm" onClick={() => insert("> A line worth quoting", "A line worth quoting")}>Quote</Button>
              <Button variant="ghost" size="sm" onClick={() => insert("- First point\n- Second point", "First point")}>List</Button>
            </div>
            <textarea ref={body} id="post-body" name="body" rows={18} value={f.body} onChange={set("body")} required aria-invalid={!!errors.body || undefined}
              aria-describedby="post-body-help" className={cx(inputClass, "tw:font-mono tw:text-sm tw:leading-relaxed")} />
            <p id="post-body-help" className={errors.body ? "tw:text-xs tw:text-red-700 tw:dark:text-red-400" : "tw:text-xs tw:text-ink/70"}>
              {errors.body ?? "Leave a blank line between paragraphs. **bold**, *italic*, [link text](https://…), ## for a heading, - for a list, > for a quote."}
            </p>
          </>
        )}
      </div>

      <fieldset>
        <legend className="tw:text-sm tw:font-medium">Who can see it</legend>
        <div className="tw:mt-2 tw:flex tw:flex-wrap tw:gap-x-6 tw:gap-y-2">
          {[["draft", "Draft: only the admin"], ["published", "Published: everyone"]].map(([v, l]) => (
            <label key={v} className="tw:inline-flex tw:items-center tw:gap-2 tw:py-2 tw:text-sm">
              <input type="radio" name={statusName} value={v} checked={f.status === v} onChange={() => setF((s) => ({ ...s, status: v }))} className="tw:h-4 tw:w-4 tw:accent-[#9c4a22]" /> {l}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="tw:flex tw:flex-wrap tw:gap-3 tw:border-t tw:border-ink/10 tw:pt-5">
        <Button type="submit" size="lg" disabled={saving}>{saving ? "Saving…" : f.status === "published" ? "Publish post" : "Save draft"}</Button>
        <Button variant="outline" size="lg" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

export function BlogAdmin() {
  const { posts, error, reload } = usePosts({ all: true });
  const [editing, setEditing] = useState(null); // null = list, {} = new, post = edit
  const [del, setDel] = useState(null);
  const toast = useToast();
  const open = async (slug) => {
    try {
      setEditing((await apiFetch(`/api/posts/${encodeURIComponent(slug)}`)).post);
    } catch (err) {
      toast({ tone: "error", title: "Couldn't open that post", desc: err.message });
    }
  };
  useEffect(() => {
    if (editing === null) reload();
  }, [editing, reload]);

  if (editing) return <Editor initial={editing.slug ? editing : null} onDone={() => setEditing(null)} />;
  if (error) return <ErrorState onRetry={reload} />;
  if (!posts) return <Loading />;
  return (
    <>
      <div className="tw:mb-5 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3">
        <p className="tw:text-sm tw:text-ink/70">{posts.length} post{posts.length === 1 ? "" : "s"}. Published posts appear on the blog and the Tech Hub straight away.</p>
        <Button onClick={() => setEditing({})}><IcPlus /> New post</Button>
      </div>
      {!posts.length ? (
        <div className="tw:rounded-3xl tw:border tw:border-dashed tw:border-ink/20 tw:p-10 tw:text-center">
          <IcImage className="tw:mx-auto tw:h-8 tw:w-8 tw:text-ink/70" />
          <p className="tw:mt-3 tw:font-semibold">No posts yet</p>
          <p className="tw:mt-1 tw:text-sm tw:text-ink/70">Write the first story: a class, an event, a Tech Hub project.</p>
          <Button className="tw:mt-4" onClick={() => setEditing({})}><IcPlus /> Write a post</Button>
        </div>
      ) : (
        <ul className="tw:space-y-3">
          {posts.map((p) => (
            <li key={p.slug} className="tw:flex tw:flex-wrap tw:items-center tw:gap-4 tw:rounded-2xl tw:bg-surface tw:p-4 tw:ring-1 tw:ring-ink/10">
              {p.cover ? <img src={p.cover.url} alt="" className="tw:h-14 tw:w-20 tw:rounded-lg tw:object-cover" /> : <span className="tw:h-14 tw:w-20 tw:rounded-lg tw:bg-sage-200" aria-hidden="true" />}
              <div className="tw:min-w-0 tw:flex-1">
                <h3 className="tw:font-sans tw:text-base tw:font-semibold">{p.title}</h3>
                <p className="tw:mt-0.5 tw:flex tw:flex-wrap tw:items-center tw:gap-2 tw:text-xs tw:text-ink/70">
                  <Badge className={p.status === "published" ? "tw:bg-emerald-100 tw:text-emerald-800" : "tw:bg-amber-100 tw:text-amber-800"}>{p.status === "published" ? "Published" : "Draft"}</Badge>
                  {p.publishedAt ? postDate(p.publishedAt) : `Last saved ${postDate(p.updatedAt)}`}
                </p>
              </div>
              <div className="tw:flex tw:gap-1">
                <Link to={`/blog/${p.slug}`} target="_blank" aria-label={`View ${p.title} (opens in a new tab)`} className="tw:inline-flex tw:rounded-full tw:p-2 tw:text-ink/70 tw:hover:bg-ink/5"><IcExternalLink /></Link>
                <Button variant="ghost" size="sm" aria-label={`Edit ${p.title}`} onClick={() => open(p.slug)}><IcPencil /></Button>
                <Button variant="ghost" size="sm" aria-label={`Delete ${p.title}`} onClick={() => setDel(p)}><IcTrash2 /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete this post?">
        <p className="tw:text-sm tw:text-ink/70"><b>{del?.title}</b> and its photos will be removed from the website for good.</p>
        <div className="tw:mt-6 tw:flex tw:justify-end tw:gap-2">
          <Button variant="outline" onClick={() => setDel(null)}>Cancel</Button>
          <Button variant="danger" onClick={async () => {
            try {
              await deletePost(del.slug);
              toast({ tone: "success", title: "Post deleted", desc: del.title });
            } catch (err) {
              toast({ tone: "error", title: "Post not deleted", desc: err.message });
            }
            setDel(null);
            reload();
          }}>Delete post</Button>
        </div>
      </Modal>
    </>
  );
}

export function MembersAdmin() {
  const [state, setState] = useState({ members: null, error: null });
  const [del, setDel] = useState(null);
  const toast = useToast();
  const load = () => apiFetch("/api/members").then((d) => setState({ members: d.members, error: null }), (error) => setState({ members: null, error }));
  useEffect(() => {
    load();
  }, []);
  if (state.error) return <ErrorState onRetry={load} />;
  if (!state.members) return <Loading />;
  return (
    <>
      <p className="tw:mb-5 tw:text-sm tw:text-ink/70">{state.members.length} account{state.members.length === 1 ? "" : "s"}. Members sign up on the website's Log in page.</p>
      <div className="tw:overflow-x-auto tw:rounded-3xl tw:bg-surface tw:ring-1 tw:ring-ink/10">
        <table className="tw:w-full tw:min-w-[640px] tw:text-left tw:text-sm">
          <caption className="tw:sr-only">Member accounts</caption>
          <thead className="tw:bg-sage-100 tw:text-xs tw:uppercase tw:tracking-wider tw:text-ink/70">
            <tr><th scope="col" className="tw:p-4">Name</th><th scope="col" className="tw:p-4">Email</th><th scope="col" className="tw:p-4">Role</th><th scope="col" className="tw:p-4">Joined</th><th scope="col" className="tw:p-4"><span className="tw:sr-only">Actions</span></th></tr>
          </thead>
          <tbody className="tw:divide-y tw:divide-ink/10">
            {state.members.map((m) => (
              <tr key={m.id}>
                <td className="tw:p-4 tw:font-semibold">{m.name}</td>
                <td className="tw:p-4"><a href={`mailto:${m.email}`} className="tw:underline tw:underline-offset-4">{m.email}</a></td>
                <td className="tw:p-4">{m.role === "admin" ? "Admin" : "Member"}</td>
                <td className="tw:p-4 tw:whitespace-nowrap">{postDate(m.createdAt)}</td>
                <td className="tw:p-4 tw:text-right">
                  {m.role !== "admin" && <Button variant="ghost" size="sm" aria-label={`Remove ${m.name}`} onClick={() => setDel(m)}><IcTrash2 /></Button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={!!del} onClose={() => setDel(null)} title="Remove this member?">
        <p className="tw:text-sm tw:text-ink/70"><b>{del?.name}</b> ({del?.email}) will no longer be able to sign in. They can sign up again later.</p>
        <div className="tw:mt-6 tw:flex tw:justify-end tw:gap-2">
          <Button variant="outline" onClick={() => setDel(null)}>Cancel</Button>
          <Button variant="danger" onClick={async () => {
            try {
              await apiFetch(`/api/members/${del.id}`, { method: "DELETE" });
              toast({ tone: "success", title: "Member removed", desc: del.name });
            } catch (err) {
              toast({ tone: "error", title: "Member not removed", desc: err.message });
            }
            setDel(null);
            load();
          }}>Remove member</Button>
        </div>
      </Modal>
    </>
  );
}
