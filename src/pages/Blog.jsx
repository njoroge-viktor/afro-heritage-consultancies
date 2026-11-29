import { Link } from "react-router-dom";
import { IcNewspaper } from "../components/icons";
import { Container, ErrorState, Loading, useTitle } from "../components/ui";
import { postDate, usePosts } from "../lib/blog";
import { useAuth } from "../lib/auth";

/** Cover image or, for posts without one, a quiet patterned panel of the same shape. */
export function Cover({ post, className = "", eager = false }) {
  if (!post.cover)
    return (
      <div className={`dots tw:flex tw:aspect-[3/2] tw:items-center tw:justify-center tw:bg-sage-200 ${className}`}>
        <IcNewspaper className="tw:h-10 tw:w-10 tw:text-sage-900/60" />
      </div>
    );
  return (
    <img src={post.cover.url} alt={post.cover.alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async"
      className={`tw:aspect-[3/2] tw:w-full tw:object-cover ${className}`} />
  );
}

function Meta({ post }) {
  return (
    <p className="tw:mt-3 tw:flex tw:flex-wrap tw:gap-x-3 tw:text-sm tw:text-ink/70">
      <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>
      <span>{post.author}</span>
    </p>
  );
}

function Tags({ tags }) {
  if (!tags?.length) return null;
  return (
    <ul className="tw:flex tw:flex-wrap tw:gap-2" aria-label="Topics">
      {tags.map((t) => <li key={t} className="tw:rounded-full tw:bg-rust/10 tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-semibold tw:text-rust">{t}</li>)}
    </ul>
  );
}

/** The newest post, large: photo and headline side by side on wide screens. */
function Lead({ post }) {
  return (
    <article className="tw:group tw:relative tw:grid tw:gap-6 tw:lg:grid-cols-[1.4fr_1fr] tw:lg:items-center">
      <div className="tw:overflow-hidden tw:rounded-3xl"><Cover post={post} eager className="tw:motion-safe:transition tw:motion-safe:duration-700 tw:motion-safe:group-hover:scale-[1.03]" /></div>
      <div>
        <Tags tags={post.tags} />
        <h2 className="tw:mt-4 tw:text-4xl tw:font-semibold tw:leading-tight tw:text-balance tw:sm:text-5xl">
          <Link to={`/blog/${post.slug}`} className="tw:after:absolute tw:after:inset-0 tw:group-hover:text-rust">{post.title}</Link>
        </h2>
        {post.excerpt && <p className="tw:mt-4 tw:text-lg tw:leading-relaxed tw:text-ink/80 tw:text-pretty">{post.excerpt}</p>}
        <Meta post={post} />
      </div>
    </article>
  );
}

function Card({ post }) {
  return (
    <article className="tw:group tw:relative tw:flex tw:flex-col">
      <div className="tw:overflow-hidden tw:rounded-2xl"><Cover post={post} className="tw:motion-safe:transition tw:motion-safe:duration-700 tw:motion-safe:group-hover:scale-[1.03]" /></div>
      <div className="tw:mt-4"><Tags tags={post.tags} /></div>
      <h3 className="tw:mt-3 tw:text-2xl tw:font-semibold tw:leading-snug tw:text-balance">
        <Link to={`/blog/${post.slug}`} className="tw:after:absolute tw:after:inset-0 tw:group-hover:text-rust">{post.title}</Link>
      </h3>
      {post.excerpt && <p className="tw:mt-2 tw:text-ink/75 tw:text-pretty">{post.excerpt}</p>}
      <Meta post={post} />
    </article>
  );
}

export default function Blog() {
  useTitle("Blog");
  const { posts, error, reload } = usePosts();
  const { user } = useAuth();
  const [lead, ...rest] = posts ?? [];
  return (
    <Container className="tw:py-14">
      <header className="tw:mb-12 tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4 tw:border-b-4 tw:border-ink tw:pb-6">
        <div>
          <h1 className="tw:text-5xl tw:font-semibold tw:sm:text-6xl">The AHC Journal</h1>
          <p className="tw:mt-3 tw:max-w-xl tw:text-lg tw:text-ink/75">Stories from our classrooms, the Tech Hub and the communities of Ngong and Marsabit.</p>
        </div>
        {user?.role === "admin" && <Link to="/admin?tab=blog" className="tw:font-semibold tw:text-rust tw:underline tw:underline-offset-4">Write a post</Link>}
      </header>
      {error ? <ErrorState onRetry={reload} /> : !posts ? <Loading /> : !posts.length ? (
        <p className="tw:rounded-3xl tw:border tw:border-dashed tw:border-ink/20 tw:p-10 tw:text-center tw:text-ink/70">The first stories are on their way. Check back soon.</p>
      ) : (
        <>
          <Lead post={lead} />
          {rest.length > 0 && (
            <section aria-labelledby="more-stories" className="tw:mt-16">
              <h2 id="more-stories" className="tw:mb-6 tw:border-t tw:border-ink/15 tw:pt-6 tw:text-2xl tw:font-semibold">More stories</h2>
              <div className="tw:grid tw:gap-x-8 tw:gap-y-12 tw:sm:grid-cols-2 tw:lg:grid-cols-3">{rest.map((p) => <Card key={p.slug} post={p} />)}</div>
            </section>
          )}
        </>
      )}
    </Container>
  );
}
