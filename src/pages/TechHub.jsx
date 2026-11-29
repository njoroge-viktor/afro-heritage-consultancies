import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import {
  IcArrowLeft, IcArrowRight, IcCamera, IcCheck, IcCode, IcLaptop, IcMegaphone, IcPalette, IcPrinter, IcTools, IcWhatsapp, IcWifi,
} from "../components/icons";
import { Photo } from "../components/media";
import { cx, useTitle } from "../components/ui";
import { AhcBlocks } from "../components/AhcBlocks";
import { MEDIA } from "../lib/media";
import { SERVICES, serviceBySlug } from "../lib/techhub";
import { postDate, usePosts } from "../lib/blog";
import { SITE, whatsappLink } from "../lib/site";
import NotFound from "./NotFound";

/*
 * AHC Tech Hub: an editorial, news-magazine look (photo-led front page, tight grid,
 * black and white with one signal yellow), set apart from the main site's sage and rust.
 * Styles live in index.css under "Tech Hub" (the .th-* classes).
 */

const ICONS = {
  "web-development": IcCode, "graphic-design": IcPalette, "digital-marketing": IcMegaphone, "photography-video": IcCamera,
  "computer-coding-classes": IcLaptop, "it-support": IcTools, coworking: IcWifi, "printing-cyber": IcPrinter,
};

function ServicesPanel() {
  return (
    <nav aria-labelledby="th-services-title" className="th-panel">
      <h2 id="th-services-title" className="th-panel__title">Services</h2>
      <ul>
        {SERVICES.map((s) => {
          const I = ICONS[s.slug];
          return (
            <li key={s.slug}>
              <NavLink to={`/tech-hub/${s.slug}`} className="th-panel__link"><I aria-hidden="true" />{s.name}</NavLink>
            </li>
          );
        })}
      </ul>
      <a href={whatsappLink("Hello AHC Tech Hub, I'd like a quote.")} target="_blank" rel="noreferrer" className="th-panel__cta">
        <IcWhatsapp /> Ask for a quote
      </a>
    </nav>
  );
}

export function TechHubLayout() {
  const { pathname } = useLocation();
  const main = useRef(null);
  const first = useRef(pathname);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (pathname === first.current) return;
    first.current = null;
    main.current?.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <div className="th">
      <a href="#th-main" className="tw:sr-only tw:focus:not-sr-only tw:focus:fixed tw:focus:left-4 tw:focus:top-4 tw:focus:z-[100] tw:focus:bg-black tw:focus:px-4 tw:focus:py-2 tw:focus:text-white">Skip to content</a>
      <header className="th-masthead">
        <div className="th-wrap th-masthead__row">
          <Link to="/tech-hub" className="th-masthead__brand">
            <AhcBlocks inverse /><span className="th-masthead__name">Tech Hub</span>
          </Link>
          <Link to="/" className="th-masthead__back"><IcArrowLeft /> Afro Heritage Consultancies</Link>
        </div>
        <nav aria-label="Tech Hub" className="th-wrap th-sections">
          <NavLink to="/tech-hub" end>Home</NavLink>
          <NavLink to="/tech-hub/web-development">Build</NavLink>
          <NavLink to="/tech-hub/computer-coding-classes">Learn</NavLink>
          <NavLink to="/tech-hub/it-support">Fix</NavLink>
          <NavLink to="/blog">Stories</NavLink>
          <a href={SITE.phoneHref}>Call {SITE.phone}</a>
        </nav>
      </header>
      <div className="th-wrap th-body">
        {/* Side panel: a sticky column on wide screens; a disclosure at the top on phones. */}
        <aside className="th-aside">
          <details className="th-aside__toggle">
            <summary>All Tech Hub services</summary>
            <ServicesPanel />
          </details>
          <div className="th-aside__fixed"><ServicesPanel /></div>
        </aside>
        <main id="th-main" ref={main} tabIndex={-1} className="th-main">
          <Outlet />
        </main>
      </div>
      <footer className="th-footer">
        <div className="th-wrap th-footer__row">
          <AhcBlocks inverse className="th-blocks--small" />
          <p>AHC Tech Hub at {SITE.address}. Open {SITE.hours}.</p>
          <Link to="/">Back to the main AHC site</Link>
        </div>
      </footer>
    </div>
  );
}

function StoryCard({ service, size = "small", headingAs: Heading = "h3" }) {
  return (
    <article className={cx("th-story", `th-story--${size}`)}>
      <Photo name={service.photo} sizes={size === "lead" ? "(min-width: 1100px) 44rem, 100vw" : "(min-width: 1100px) 16rem, (min-width: 640px) 50vw, 100vw"}
        priority={size === "lead"} className="th-story__media" imgClassName="th-story__img" alt="" />
      <div className="th-story__text">
        <Heading className="th-story__title"><Link to={`/tech-hub/${service.slug}`} className="th-story__link">{service.name}</Link></Heading>
        <p>{service.short}</p>
      </div>
    </article>
  );
}

export function TechHubHome() {
  useTitle("Tech Hub");
  const { posts } = usePosts();
  const [lead, second, third, ...rest] = SERVICES;
  return (
    <>
      <section aria-labelledby="th-front" className="th-front">
        <h1 id="th-front" className="th-front__title">Build it, learn it, fix it, in Ngong.</h1>
        <p className="th-front__standfirst">The AHC Tech Hub makes websites, designs and videos for local businesses, teaches computer and coding skills, and keeps laptops and offices running. One door at Kony House, Zambia stage.</p>
        <div className="th-front__grid">
          <StoryCard service={lead} size="lead" headingAs="h2" />
          <div className="th-front__side">
            <StoryCard service={second} headingAs="h2" />
            <StoryCard service={third} headingAs="h2" />
          </div>
        </div>
      </section>

      <section aria-labelledby="th-more" className="th-section">
        <h2 id="th-more" className="th-section__title">More from the Tech Hub</h2>
        <div className="th-grid">{rest.map((s) => <StoryCard key={s.slug} service={s} />)}</div>
      </section>

      {posts?.length > 0 && (
        <section aria-labelledby="th-stories" className="th-section">
          <h2 id="th-stories" className="th-section__title">Latest stories</h2>
          <ol className="th-headlines">
            {posts.slice(0, 4).map((p) => (
              <li key={p.slug}>
                <Link to={`/blog/${p.slug}`}>{p.title}</Link>
                <time dateTime={p.publishedAt}>{postDate(p.publishedAt)}</time>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="th-visit" className="th-band">
        <h2 id="th-visit">Bring us a project, a question or a broken laptop.</h2>
        <p>Walk in at {SITE.address}, or message us and we'll reply the same day.</p>
        <div className="th-band__actions">
          <a href={whatsappLink("Hello AHC Tech Hub, I'd like to talk about a project.")} target="_blank" rel="noreferrer" className="th-button th-button--yellow"><IcWhatsapp /> WhatsApp the Tech Hub</a>
          <a href={SITE.phoneHref} className="th-button">Call {SITE.phone}</a>
        </div>
      </section>
    </>
  );
}

export function TechHubService() {
  const { service: slug } = useParams();
  const s = serviceBySlug(slug);
  useTitle(s ? `${s.name} · Tech Hub` : "Page not found");
  if (!s) return <NotFound />;
  const I = ICONS[s.slug];
  const others = SERVICES.filter((o) => o.slug !== s.slug).slice(0, 3);
  return (
    <article className="th-service">
      <header className="th-service__head">
        <p className="th-kicker"><I aria-hidden="true" /> Tech Hub service</p>
        <h1 className="th-front__title">{s.name}</h1>
        <p className="th-front__standfirst">{s.intro}</p>
      </header>
      <figure className="th-service__figure">
        <Photo name={s.photo} priority sizes="(min-width: 1100px) 52rem, 100vw" imgClassName="th-service__img" />
        <figcaption>{MEDIA[s.photo].alt}</figcaption>
      </figure>
      <div className="th-service__cols">
        <section aria-labelledby="th-includes">
          <h2 id="th-includes" className="th-section__title">What we do</h2>
          <ul className="th-checks">{s.includes.map((x) => <li key={x}><IcCheck aria-hidden="true" />{x}</li>)}</ul>
        </section>
        <section aria-labelledby="th-for">
          <h2 id="th-for" className="th-section__title">Who it's for</h2>
          <p className="th-service__for">{s.forWho}</p>
          <div className="th-band__actions">
            <a href={whatsappLink(`Hello AHC Tech Hub, I'd like a quote for ${s.name.toLowerCase()}.`)} target="_blank" rel="noreferrer" className="th-button th-button--yellow"><IcWhatsapp /> Ask for a quote</a>
            {s.link && <Link to={s.link.to} className="th-button th-button--outline">{s.link.label} <IcArrowRight /></Link>}
          </div>
        </section>
      </div>
      <section aria-labelledby="th-related" className="th-section">
        <h2 id="th-related" className="th-section__title">Also at the Tech Hub</h2>
        <div className="th-grid">{others.map((o) => <StoryCard key={o.slug} service={o} />)}</div>
      </section>
    </article>
  );
}
