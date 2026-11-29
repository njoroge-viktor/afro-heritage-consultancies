import { Link, useParams } from "react-router-dom";
import { IcArrowLeft, IcWhatsapp } from "../components/icons";
import { ButtonLink, Container, ErrorState, Loading, useTitle } from "../components/ui";
import { Markdown } from "../components/Markdown";
import { postDate, readingTime, usePost } from "../lib/blog";
import { whatsappLink } from "../lib/site";
import NotFound from "./NotFound";

export default function BlogPost() {
  const { slug } = useParams();
  const { post, error, loading } = usePost(slug);
  useTitle(post ? post.title : loading ? "Blog" : "Page not found");
  if (loading) return <Loading />;
  if (error && /doesn't exist/.test(error.message)) return <NotFound />;
  if (error) return <Container className="tw:py-14"><ErrorState /></Container>;

  return (
    <article className="tw:pb-8">
      <header className="tw:mx-auto tw:max-w-3xl tw:px-4 tw:pt-12 tw:sm:px-6">
        <Link to="/blog" className="tw:inline-flex tw:items-center tw:gap-2 tw:text-sm tw:font-semibold tw:text-rust"><IcArrowLeft /> The AHC Journal</Link>
        {post.tags?.length > 0 && <p className="tw:mt-8 tw:text-sm tw:font-semibold tw:text-rust">{post.tags.join(", ")}</p>}
        <h1 className="tw:mt-3 tw:text-4xl tw:font-semibold tw:leading-[1.08] tw:text-balance tw:sm:text-6xl">{post.title}</h1>
        {post.excerpt && <p className="tw:mt-5 tw:text-xl tw:leading-relaxed tw:text-ink/80 tw:text-pretty">{post.excerpt}</p>}
        <p className="tw:mt-6 tw:flex tw:flex-wrap tw:gap-x-4 tw:gap-y-1 tw:border-y tw:border-ink/15 tw:py-3 tw:text-sm tw:text-ink/70">
          <span>By <span className="tw:font-semibold tw:text-ink">{post.author}</span></span>
          {post.publishedAt && <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>}
          <span>{readingTime(post.body)} min read</span>
          {post.status !== "published" && <span className="tw:font-semibold tw:text-amber-800 tw:dark:text-amber-300">Draft, only you can see this</span>}
        </p>
      </header>
      {post.cover && (
        <figure className="tw:mx-auto tw:mt-10 tw:max-w-5xl tw:px-4 tw:sm:px-6">
          <img src={post.cover.url} alt={post.cover.alt} fetchPriority="high" decoding="async" className="tw:aspect-[3/2] tw:w-full tw:rounded-3xl tw:object-cover" />
        </figure>
      )}
      <div className="prose tw:mx-auto tw:mt-10 tw:max-w-3xl tw:px-4 tw:sm:px-6">
        <Markdown source={post.body} />
      </div>
      <Container className="tw:mt-16">
        <div className="tw:mx-auto tw:flex tw:max-w-3xl tw:flex-col tw:gap-4 tw:rounded-3xl tw:bg-sage-100 tw:p-7 tw:sm:flex-row tw:sm:items-center tw:sm:justify-between">
          <p className="tw:font-display tw:text-xl tw:font-semibold">Want to be part of the next story?</p>
          <div className="tw:flex tw:flex-wrap tw:gap-3">
            <ButtonLink to="/programs">See our programs</ButtonLink>
            <ButtonLink to={whatsappLink(`Hello AHC, I just read "${post.title}" on your blog.`)} variant="whatsapp"><IcWhatsapp /> Talk to us</ButtonLink>
          </div>
        </div>
      </Container>
    </article>
  );
}
