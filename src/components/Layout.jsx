import { Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Offcanvas } from "bootstrap";
import { IcChevronDown, IcClock, IcLogIn, IcMapPin, IcMenu, IcPhone, IcUser, IcWhatsapp } from "./icons";
import { Container, Loading, Logo, ThemeToggle, btn, cx, useTooltip } from "./ui";
import { SITE, whatsappLink } from "../lib/site";
import { useAuth } from "../lib/auth";

const MEDIA = [
  { to: "/events", label: "Events" },
  { to: "/gallery", label: "Gallery" },
];

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/programs", label: "Programs" },
  { to: "/tech-hub", label: "Explore Tech Hub", cta: true },
  { label: "Media", children: MEDIA },
  { to: "/resources", label: "Resources" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

/** "Explore Tech Hub" stands out from the other links as a red button. */
const techHubButton = "tw:inline-flex tw:items-center tw:rounded-full tw:bg-red-700 tw:px-4 tw:py-2 tw:text-sm tw:font-semibold tw:text-white tw:shadow-sm tw:transition tw:hover:bg-red-800";

/** Browsers without the Popover API (before Safari 17 / Firefox 125) get a plain show/hide list. */
const HAS_POPOVER = typeof HTMLElement !== "undefined" && Object.hasOwn(HTMLElement.prototype, "popover");

/**
 * Desktop "Media" dropdown: a button and a native popover list (light dismiss and Escape
 * come built in). popoverTarget makes the button the list's anchor, so CSS places the
 * list under it (.nav-dropdown in index.css). It closes when focus leaves or a link is chosen.
 */
function MediaMenu({ items }) {
  const { pathname } = useLocation();
  const button = useRef(null);
  const list = useRef(null);
  const [open, setOpen] = useState(false);
  const active = items.some((i) => pathname.startsWith(i.to));
  const close = () => (HAS_POPOVER ? list.current.matches(":popover-open") && list.current.hidePopover() : setOpen(false));

  useEffect(() => {
    const el = list.current;
    if (!HAS_POPOVER) return;
    const onToggle = (e) => {
      setOpen(e.newState === "open");
      // No anchor positioning (older browsers): place it under the button by hand.
      if (e.newState === "open" && !CSS.supports("position-area", "block-end")) {
        const b = button.current.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const top = b.bottom + 8 + r.height > innerHeight ? b.top - 8 - r.height : b.bottom + 8;
        Object.assign(el.style, { top: `${top}px`, left: `${Math.min(Math.max(0, b.left), innerWidth - r.width)}px` });
      }
    };
    el.addEventListener("toggle", onToggle);
    return () => el.removeEventListener("toggle", onToggle);
  }, []);
  return (
    <div className="tw:relative" onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); }}
      onKeyDown={HAS_POPOVER ? undefined : (e) => { if (e.key === "Escape" && open) { setOpen(false); button.current.focus(); } }}>
      <button ref={button} type="button" aria-expanded={open} aria-controls="media-menu"
        {...(HAS_POPOVER ? { popoverTarget: "media-menu" } : { onClick: () => setOpen((o) => !o) })}
        className={cx("link-slide tw:inline-flex tw:items-center tw:gap-1 tw:py-1 tw:text-sm tw:font-medium tw:transition", active ? "active tw:text-rust" : "tw:text-ink/70 tw:hover:text-ink")}>
        Media <IcChevronDown aria-hidden="true" className={cx("tw:h-3 tw:w-3 tw:transition", open && "tw:rotate-180")} />
      </button>
      <ul ref={list} id="media-menu" className="nav-dropdown" {...(HAS_POPOVER ? { popover: "auto" } : { hidden: !open })}>
        {items.map((i) => (
          <li key={i.to}>
            <NavLink to={i.to} onClick={close} className={({ isActive }) => cx("tw:block tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:font-medium", isActive ? "tw:bg-sage-200" : "tw:hover:bg-ink/5")}>{i.label}</NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Mobile menu "Media": a button that shows or hides Events and Gallery under it. */
function MediaDisclosure({ items }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(() => items.some((i) => pathname.startsWith(i.to)));
  return (
    <div>
      <button type="button" aria-expanded={open} aria-controls="media-menu-mobile" onClick={() => setOpen((o) => !o)}
        className="tw:flex tw:w-full tw:items-center tw:justify-between tw:rounded-xl tw:px-4 tw:py-3 tw:font-medium tw:transition tw:hover:bg-ink/5">
        Media <IcChevronDown aria-hidden="true" className={cx("tw:h-4 tw:w-4 tw:transition", open && "tw:rotate-180")} />
      </button>
      <ul id="media-menu-mobile" hidden={!open} className="tw:ms-4 tw:border-s tw:border-ink/15 tw:ps-2">
        {items.map((i) => (
          <li key={i.to}>
            <NavLink to={i.to} className={({ isActive }) => cx("tw:block tw:rounded-xl tw:px-4 tw:py-3 tw:font-medium tw:transition", isActive ? "tw:bg-sage-300" : "tw:hover:bg-ink/5")}>{i.label}</NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Account link: "Log in" when signed out; "Admin" or "Your account" when signed in. */
function AccountLink({ className }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Link to="/login" className={className}><IcLogIn /> Log in</Link>;
  return user.role === "admin"
    ? <Link to="/admin" className={className}><IcUser /> Admin</Link>
    : <Link to="/account" className={className}><IcUser /> Your account</Link>;
}

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const drawer = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Bootstrap Offcanvas for the mobile menu; close it whenever the route changes.
  useEffect(() => {
    const el = drawer.current;
    const oc = Offcanvas.getOrCreateInstance(el);
    return () => oc.dispose();
  }, []);
  useEffect(() => {
    Offcanvas.getInstance(drawer.current)?.hide();
  }, [pathname]);

  return (
    <header className={cx("tw:sticky tw:top-0 tw:z-50 tw:transition tw:duration-300", scrolled ? "tw:bg-cream/90 tw:shadow-sm tw:backdrop-blur" : "tw:bg-cream")}>
      <Container className={cx("tw:flex tw:items-center tw:justify-between tw:gap-4 tw:transition-all tw:duration-300 tw:motion-reduce:transition-none", scrolled ? "tw:h-16" : "tw:h-20")}>
        <Link to="/" aria-label={`${SITE.name} home`} className="tw:shrink-0 tw:transition tw:hover:opacity-80">
          <Logo className={cx("tw:w-auto tw:transition-all tw:duration-300 tw:motion-reduce:transition-none", scrolled ? "tw:h-10" : "tw:h-12 tw:sm:h-14")} />
        </Link>
        <nav aria-label="Main" className="tw:hidden tw:items-center tw:gap-5 tw:xl:flex">
          {links.map((l) =>
            l.children ? <MediaMenu key={l.label} items={l.children} />
            : l.cta ? <Link key={l.to} to={l.to} className={techHubButton}>{l.label}</Link>
            : (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => cx("link-slide tw:py-1 tw:text-sm tw:font-medium tw:transition", isActive ? "active tw:text-rust" : "tw:text-ink/70 tw:hover:text-ink")}>
                {l.label}
              </NavLink>
            ),
          )}
        </nav>
        <div className="tw:flex tw:items-center tw:gap-2">
          <ThemeToggle />
          <AccountLink className="tw:inline-flex tw:items-center tw:gap-1.5 tw:rounded-full tw:px-3 tw:py-2 tw:text-sm tw:font-semibold tw:text-ink/80 tw:hover:bg-ink/5 tw:hover:text-ink tw:max-md:hidden" />
          <Link to="/enroll" className={btn("primary", "md", "tw:max-md:hidden")}>Enrol now</Link>
          <button type="button" data-bs-toggle="offcanvas" data-bs-target="#mobile-nav" aria-controls="mobile-nav" aria-label="Open menu"
            className="tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-full tw:transition tw:hover:bg-ink/5 tw:xl:hidden">
            <IcMenu className="tw:h-6 tw:w-6" />
          </button>
        </div>
      </Container>

      {/* Bootstrap offcanvas drawer (mobile) */}
      <div ref={drawer} className="offcanvas offcanvas-end" tabIndex={-1} id="mobile-nav" aria-labelledby="mobile-nav-title">
        <div className="offcanvas-header">
          <h2 id="mobile-nav-title" className="offcanvas-title tw:text-xl tw:font-semibold">Menu</h2>
          <button type="button" className="btn-close" data-bs-dismiss="offcanvas" aria-label="Close menu" />
        </div>
        <div className="offcanvas-body tw:flex tw:flex-col tw:gap-1">
          <nav aria-label="Main" className="tw:flex tw:flex-col tw:gap-1">
            {links.map((l) =>
              l.children ? <MediaDisclosure key={l.label} items={l.children} />
              : l.cta ? <Link key={l.to} to={l.to} className={cx(techHubButton, "tw:my-1 tw:justify-center tw:py-3 tw:text-base")}>{l.label}</Link>
              : (
                <NavLink key={l.to} to={l.to} end={l.end}
                  className={({ isActive }) => cx("tw:flex tw:items-center tw:justify-between tw:rounded-xl tw:px-4 tw:py-3 tw:font-medium tw:transition", isActive ? "tw:bg-sage-300" : "tw:hover:bg-ink/5")}>
                  {l.label}
                </NavLink>
              ),
            )}
          </nav>
          <div className="tw:mt-4 tw:grid tw:gap-2">
            <AccountLink className={btn("outline", "md")} />
            <Link to="/enroll" className={btn("primary", "md")}>Enrol now</Link>
            <a href={whatsappLink()} target="_blank" rel="noreferrer" className={btn("whatsapp", "md")}><IcWhatsapp /> WhatsApp us</a>
          </div>
          <p className="tw:mt-auto tw:pt-6 tw:text-sm tw:text-ink/70">{SITE.address}<br />{SITE.hours}</p>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="tw:mt-24 tw:bg-night tw:text-paper">
      <Container className="tw:grid tw:gap-10 tw:py-14 tw:md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="tw:flex tw:items-center tw:gap-3">
            <img src="/images/eagle.png" alt="" width="72" height="47" className="tw:h-11 tw:w-auto" />
            <div>
              <p className="tw:font-display tw:text-xl tw:font-semibold">{SITE.name}</p>
              <p className="tw:text-sm tw:italic tw:text-leaf">{SITE.tagline}</p>
            </div>
          </div>
          <p className="tw:mt-5 tw:max-w-sm tw:text-sm tw:leading-relaxed tw:text-paper/70">
            A Kenyan community education organization helping learners and families learn, earn and connect.
          </p>
        </div>
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className="tw:font-sans tw:text-sm tw:font-semibold tw:text-leaf">Site</h2>
          <ul className="tw:mt-4 tw:space-y-2 tw:text-sm tw:text-paper/80">
            {[["Programs", "/programs"], ["Explore Tech Hub", "/tech-hub"], ["Events", "/events"], ["Gallery", "/gallery"], ["Resources", "/resources"], ["Blog", "/blog"], ["Enrol now", "/enroll"], ["About", "/about"], ["Contact", "/contact"]].map(([l, to]) => (
              <li key={to}><Link to={to} className="tw:hover:text-leaf">{l}</Link></li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="tw:font-sans tw:text-sm tw:font-semibold tw:text-leaf">Visit or call</h2>
          <ul className="tw:mt-4 tw:space-y-3 tw:text-sm tw:text-paper/80">
            <li className="tw:flex tw:gap-2"><IcMapPin className="tw:mt-0.5 tw:text-leaf" />{SITE.address}</li>
            <li className="tw:flex tw:gap-2"><IcClock className="tw:mt-0.5 tw:text-leaf" />{SITE.hours}</li>
            <li className="tw:flex tw:gap-2"><IcPhone className="tw:mt-0.5 tw:text-leaf" /><a href={SITE.phoneHref} className="tw:hover:text-leaf">{SITE.phone}</a></li>
            <li className="tw:flex tw:gap-2"><IcWhatsapp className="tw:mt-0.5 tw:text-leaf" /><a href={whatsappLink()} target="_blank" rel="noreferrer" className="tw:hover:text-leaf">Chat on WhatsApp</a></li>
          </ul>
        </div>
      </Container>
      <div className="tw:border-t tw:border-paper/10">
        <Container className="tw:flex tw:flex-col tw:items-center tw:justify-between tw:gap-2 tw:py-5 tw:text-xs tw:text-paper/60 tw:sm:flex-row">
          <p>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
          <Link to="/login?next=/admin" className="link-slide tw:hover:text-leaf">Admin login</Link>
        </Container>
      </div>
      {/* Fixed to the corner of the screen; kept in the footer landmark for screen-reader users. */}
      <WhatsAppFloat />
    </footer>
  );
}

function WhatsAppFloat() {
  const { pathname } = useLocation();
  const ref = useTooltip("Chat with us on WhatsApp", "left");
  if (pathname.startsWith("/admin")) return null;
  return (
    <a ref={ref} href={whatsappLink()} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp"
      className="tw:fixed tw:bottom-5 tw:right-5 tw:z-40 tw:flex tw:h-14 tw:w-14 tw:items-center tw:justify-center tw:rounded-full tw:bg-whatsapp tw:text-3xl tw:text-night tw:shadow-lg tw:shadow-black/25 tw:transition tw:duration-300 tw:motion-safe:hover:scale-110 tw:motion-safe:hover:-rotate-12">
      <span className="pulse-3 tw:absolute tw:inset-0 tw:rounded-full tw:bg-whatsapp tw:opacity-30" aria-hidden />
      <IcWhatsapp className="tw:relative" />
    </a>
  );
}

export default function Layout() {
  const { pathname, hash } = useLocation();
  const main = useRef(null);
  const firstPath = useRef(pathname);
  useEffect(() => {
    // Links like /about#director land on that section; other route changes start at the top.
    // "instant": the page-wide smooth scrolling is for in-page jumps, not for new pages.
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  useEffect(() => {
    // After moving to another page, start keyboard and screen-reader users at its content
    // (not on the link they clicked, which may no longer exist). Not on first load.
    if (pathname === firstPath.current) return;
    firstPath.current = null;
    if (!hash) main.current?.focus({ preventScroll: true });
  }, [pathname, hash]);
  return (
    <>
      <a href="#main" className="tw:sr-only tw:focus:not-sr-only tw:focus:fixed tw:focus:left-4 tw:focus:top-4 tw:focus:z-[100] tw:focus:rounded-full tw:focus:bg-ink tw:focus:px-4 tw:focus:py-2 tw:focus:text-cream">Skip to content</a>
      <Navbar />
      <main id="main" ref={main} tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
