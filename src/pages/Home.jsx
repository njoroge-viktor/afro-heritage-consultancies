import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Carousel } from "bootstrap";
import {
  IcArrowRight, IcBookOpen, IcCalendarDays, IcChevronLeft, IcChevronRight, IcClock, IcCoffee, IcDownload, IcListChecks, IcMountain, IcPause, IcPhoneCall, IcPlay, IcSend,
  IcUsers, IcVideo, IcWhatsapp, IcWifi,
} from "../components/icons";
import { ButtonLink, Container, Eyebrow, SectionTitle, cx, useTitle } from "../components/ui";
import { EventCard, ProgramCard } from "../components/cards";
import { Photo, TestimonialVideo } from "../components/media";
import { LogoSystem, SpaceBackdrop } from "../components/SpaceScene";
import { AhcBlocks } from "../components/AhcBlocks";
import { GALLERY } from "../lib/media";
import { seatsLeft, useResource } from "../lib/api";
import { CATEGORIES, SITE, todayISO, whatsappLink } from "../lib/site";

const pillarIcons = { education: IcBookOpen, digital: IcVideo, community: IcMountain };

const ticker = [
  [IcBookOpen, "CBE tuition"], [IcBookOpen, "8-4-4 tuition"], [IcUsers, "Spoken English"], [IcSend, "Digital marketing"],
  [IcVideo, "Photography"], [IcVideo, "Video editing"], [IcMountain, "Ngong Hills hikes"], [IcUsers, "Photo walks"], [IcWifi, "Coworking space"],
];

const faqs = [
  ["How do I enrol?", "Pick a program or event and send the short enrollment form. It takes under two minutes. Our team then calls or WhatsApps you within 24 hours to confirm the details."],
  ["Do I pay when I send a request?", "No. Sending a request is free. We confirm the schedule and fees with you first, before anything is paid."],
  ["Where are you located?", `We're at ${SITE.address}. The office is open ${SITE.hours}.`],
  ["Do you offer online classes?", "Spoken English coaching is available online for international learners, and some workshops — like Raise Smart, Raise Safe — are delivered online."],
  ["Can adults join, or is it only for school learners?", "Adults are very welcome: spoken English coaching, digital skills courses, hikes, photo walks and the coworking space are all open to adults."],
];

const HERO_SLIDES = [
  { name: "hero-01-classroom-ai-lesson", position: "center 30%" },
  // The Director stands mid-frame, so on wider screens this photo fills the right half (58% on large screens) of the hero and the text sits on plain dark background.
  { name: "director-03-arms-crossed-portrait", position: "57% 30%", split: true },
  { name: "hero-02-youth-media-session", position: "center 40%" },
  { name: "hero-03-smiling-student", position: "70% center" },
  // Closing brand slide: the logo as the sun of a small solar system above an Africa-shaped field (components/SpaceScene).
  // On phones the headline steps aside so the scene shows on its own.
  { name: "logo-dark", logo: true },
];

/**
 * Full-bleed photo hero (Bootstrap carousel, fade). Slide 1 is the LCP image; slides 2–3
 * load lazily, each warmed up shortly before it is shown. Auto-advances every 6 s unless
 * the visitor prefers reduced motion, pauses it, hovers it or focuses inside it.
 * Overlays stay in the left 80% so the watermark (bottom-right) is never covered.
 */
function Hero() {
  const ref = useRef(null);
  const [reduce] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [playing, setPlaying] = useState(!reduce);
  const [active, setActive] = useState(0);
  const hold = useRef(false);

  useEffect(() => {
    const el = ref.current;
    const c = Carousel.getOrCreateInstance(el, { interval: false, ride: false, pause: false, touch: true, keyboard: true });
    const warm = (i) => el.querySelectorAll(".carousel-item img")[i]?.setAttribute("loading", "eager");
    const onSlid = (e) => {
      setActive(e.to);
      warm((e.to + 1) % HERO_SLIDES.length);
    };
    el.addEventListener("slid.bs.carousel", onSlid);
    const t = setTimeout(() => warm(1), 3500);
    return () => {
      clearTimeout(t);
      el.removeEventListener("slid.bs.carousel", onSlid);
      c.dispose();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      if (!hold.current && !document.hidden) Carousel.getInstance(ref.current)?.next();
    }, 6000);
    return () => clearInterval(id);
  }, [playing]);

  const go = (dir) => Carousel.getInstance(ref.current)?.[dir]();
  const ctl = "tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-full tw:bg-white/15 tw:text-white tw:backdrop-blur tw:transition tw:hover:bg-white/30";

  return (
    <section
      aria-roledescription="carousel" aria-label="Afro Heritage Consultancies in pictures"
      onMouseEnter={() => (hold.current = true)} onMouseLeave={() => (hold.current = false)}
      onFocus={() => (hold.current = true)} onBlur={() => (hold.current = false)}
      className={cx("tw:relative tw:isolate tw:h-[78svh] tw:max-h-[860px] tw:min-h-[520px] tw:overflow-hidden tw:bg-night tw:text-white", !playing && "is-paused")}
    >
      <div ref={ref} id="home-hero" className="carousel slide carousel-fade tw:absolute tw:inset-0 tw:z-0">
        <div className="carousel-inner tw:h-full">
          {HERO_SLIDES.map((s, i) => (
            <div key={s.name} className={cx("carousel-item tw:h-full", i === 0 && "active")} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${HERO_SLIDES.length}`}>
              {s.logo ? (
                <div className="tw:relative tw:h-full tw:bg-black">
                  <SpaceBackdrop className="tw:absolute tw:inset-0 tw:h-full tw:w-full" />
                  <LogoSystem className="tw:absolute tw:inset-0 tw:h-full tw:w-full tw:md:left-auto tw:md:w-1/2" />
                </div>
              ) : s.split ? (
                <div className="tw:relative tw:h-full tw:bg-night">
                  <Photo name={s.name} position={s.position} fetchPriority="low" sizes="(min-width: 1280px) 58vw, (min-width: 768px) 50vw, 100vw" className="tw:absolute tw:inset-y-0 tw:right-0 tw:w-full tw:md:w-1/2 tw:xl:w-[58%]" imgClassName="tw:h-full tw:w-full tw:object-cover" />
                  {/* soften the photo's left edge into the dark panel (left edge only; watermark corner untouched) */}
                  <div aria-hidden className="tw:absolute tw:inset-y-0 tw:hidden tw:w-[14%] tw:bg-gradient-to-r tw:from-night tw:to-transparent tw:md:left-1/2 tw:md:block tw:xl:left-[42%]" />
                </div>
              ) : (
                <Photo name={s.name} priority={i === 0} fetchPriority={i === 0 ? undefined : "low"} sizes="100vw" position={s.position} className="tw:h-full" imgClassName="tw:h-full tw:w-full tw:object-cover" />
              )}
            </div>
          ))}
        </div>
      </div>
      {/* Left-to-right gradient for text contrast. Masked so the bottom-right 20% × 20% (the watermark) stays clear. */}
      {/* Not needed on wider screens while the Director slide shows: its text sits on a plain dark panel. */}
      <div aria-hidden className={cx("hero-shade tw:pointer-events-none tw:absolute tw:inset-0 tw:z-10 tw:transition-opacity tw:duration-700", HERO_SLIDES[active].logo ? "tw:opacity-0" : HERO_SLIDES[active].split && "tw:md:opacity-0")} />

      <Container className="tw:relative tw:z-10 tw:flex tw:h-full tw:flex-col tw:justify-center tw:pb-16">
        <div className={cx("enter-left tw:transition-opacity tw:duration-700", HERO_SLIDES[active].logo && "tw:max-md:invisible tw:max-md:opacity-0")}>
        <div className="tw:max-w-[78%] tw:sm:max-w-xl tw:md:max-w-[22rem] tw:lg:max-w-[30rem] tw:xl:max-w-xl tw:[text-shadow:0_1px_12px_rgb(0_0_0/0.45)]">
          <p className="tw:text-xs tw:font-semibold tw:uppercase tw:tracking-[0.2em] tw:text-white">Ngong & Marsabit, Kenya · Community education</p>
          <h1 className="tw:mt-4 tw:text-4xl tw:font-semibold tw:leading-[1.05] tw:sm:text-6xl tw:xl:text-7xl">
            Touching Minds,<br /><span className="tw:italic tw:text-leaf">Educating Hearts</span>
          </h1>
          <p className="tw:mt-5 tw:text-base tw:leading-relaxed tw:text-white tw:sm:text-lg">
            Quality tuition, practical digital skills and community programs that help learners and families <b>learn, earn and connect</b>.
          </p>
          <div className="tw:mt-7 tw:flex tw:flex-wrap tw:gap-3 tw:[text-shadow:none]">
            <ButtonLink to="/enroll" size="lg">Enrol now <IcArrowRight className="nudge" /></ButtonLink>
            <ButtonLink to="/programs" size="lg" variant="outline" className="tw:border-white/60 tw:bg-black/20 tw:text-white tw:hover:border-leaf tw:hover:text-leaf">Browse programs</ButtonLink>
          </div>
        </div>
        </div>
      </Container>

      {/* Slide controls, bottom-left (the bottom-right holds the photo watermark). */}
      <Container className="tw:absolute tw:inset-x-0 tw:bottom-5 tw:z-10 tw:flex tw:items-center tw:gap-2">
        <button type="button" onClick={() => go("prev")} aria-controls="home-hero" aria-label="Previous slide" className={ctl}><IcChevronLeft /></button>
        <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause slideshow" : "Play slideshow"} className={ctl}>{playing ? <IcPause /> : <IcPlay />}</button>
        <button type="button" onClick={() => go("next")} aria-controls="home-hero" aria-label="Next slide" className={ctl}><IcChevronRight /></button>
        <div className="tw:ml-1 tw:flex">
          {HERO_SLIDES.map((s, i) => (
            <button key={s.name} type="button" onClick={() => Carousel.getInstance(ref.current)?.to(i)} aria-label={`Show slide ${i + 1}`} aria-current={active === i ? "true" : undefined}
              className="tw:group tw:flex tw:h-10 tw:min-w-10 tw:items-center tw:justify-center tw:px-1">
              <span className={cx("tw:h-1.5 tw:rounded-full tw:transition-all tw:motion-reduce:transition-none tw:forced-colors:bg-[CanvasText]", active === i ? "tw:w-8 tw:bg-white" : "tw:w-4 tw:bg-white/60 tw:group-hover:bg-white/90")} />
            </button>
          ))}
        </div>
      </Container>
      {/* Says which slide is showing. Quiet while the slideshow plays by itself, so it never interrupts. */}
      <p className="tw:sr-only" aria-live={playing ? "off" : "polite"}>Slide {active + 1} of {HERO_SLIDES.length}</p>
    </section>
  );
}

/**
 * Bootstrap carousel: "Life at AHC". Advances every 5.5 s like the hero: not for visitors
 * who prefer reduced motion, never while hovered or focused, and it has a pause button
 * (WCAG 2.2.2).
 */
function Highlights() {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [active, setActive] = useState(0);
  const hold = useRef(false);
  useEffect(() => {
    const el = ref.current;
    const c = Carousel.getOrCreateInstance(el, { interval: false, ride: false, pause: false, touch: true });
    const onSlid = (e) => setActive(e.to);
    el.addEventListener("slid.bs.carousel", onSlid);
    return () => {
      el.removeEventListener("slid.bs.carousel", onSlid);
      c.dispose();
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      if (!hold.current && !document.hidden) Carousel.getInstance(ref.current)?.next();
    }, 5500);
    return () => clearInterval(id);
  }, [playing]);
  const slides = [
    { img: "/images/flyer-coworking.jpg", alt: "Coworking Office Workspace flyer", tag: "Coworking", title: "A calm workspace in Ngong", text: "Reading space, meeting space, 24 hr Wi-Fi, and teas & coffees — open 7:30 a.m. to 6:30 p.m.", to: "/programs/coworking-space", cta: "Book a space", tone: "tw:bg-night tw:text-paper" },
    { img: "/images/flyer-raise-smart.jpg", alt: "Raise Smart, Raise Safe parenting workshop flyer", tag: "Workshops", title: "Raise Smart, Raise Safe", text: "Our free online workshop on parenting in the digital age, with Dr. John Bosco Kiingati, PhD. Ask us about the next session.", to: "/events", cta: "See events", tone: "tw:bg-rust-fill tw:text-white" },
    { icon: IcVideo, tag: "Digital skills", title: "Skills you can earn with", text: "Digital marketing, photography, video and editing for young people and small businesses.", to: "/programs?category=digital", cta: "Explore courses", tone: "tw:bg-gradient-to-br tw:from-rust-fill tw:to-night tw:text-white" },
    { icon: IcMountain, tag: "Community", title: "Hikes, walks and stories", text: "Monthly Ngong Hills hikes and photo walks that bring neighbours together.", to: "/programs?category=community", cta: "Join a group", tone: "tw:bg-gradient-to-br tw:from-sage-600 tw:to-night tw:text-white" },
  ];
  return (
    <section ref={ref} id="ahc-highlights" className="carousel slide tw:overflow-hidden tw:rounded-[2rem] tw:shadow-2xl" aria-roledescription="carousel" aria-label="Life at AHC"
      onMouseEnter={() => (hold.current = true)} onMouseLeave={() => (hold.current = false)}
      onFocus={() => (hold.current = true)} onBlur={() => (hold.current = false)}>
      <div className="carousel-indicators tw:mb-5">
        {slides.map((s, i) => (
          <button key={s.title} type="button" data-bs-target="#ahc-highlights" data-bs-slide-to={i} className={i === 0 ? "active" : ""} aria-current={i === 0 ? "true" : undefined} aria-label={`Slide ${i + 1}: ${s.title}`} />
        ))}
      </div>
      <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause slideshow" : "Play slideshow"}
        className="tw:absolute tw:bottom-4 tw:left-16 tw:z-[2] tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-full tw:bg-white/15 tw:text-white tw:transition tw:hover:bg-white/30">
        {playing ? <IcPause /> : <IcPlay />}
      </button>
      <div className="carousel-inner">
        {slides.map((s, i) => (
          <div key={s.title} className={cx("carousel-item", i === 0 && "active")} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
            <div className={cx("tw:grid tw:min-h-[420px] tw:items-center tw:gap-8 tw:px-8 tw:pb-16 tw:pt-10 tw:sm:px-16 tw:md:grid-cols-[1.2fr_1fr]", s.tone)}>
              <div>
                <span className="tw:inline-block tw:rounded-full tw:bg-white/15 tw:px-3 tw:py-1 tw:text-xs tw:font-semibold tw:uppercase tw:tracking-wider">{s.tag}</span>
                <h3 className="tw:mt-4 tw:text-3xl tw:font-semibold tw:leading-tight tw:sm:text-4xl">{s.title}</h3>
                <p className="tw:mt-3 tw:max-w-md tw:opacity-85">{s.text}</p>
                <Link to={s.to} className="tw:mt-6 tw:inline-flex tw:items-center tw:gap-2 tw:rounded-full tw:bg-white tw:px-5 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-night tw:transition tw:hover:bg-leaf">{s.cta} <IcArrowRight className="nudge" /></Link>
              </div>
              {s.img ? (
                <div className="zoom tw:mx-auto tw:hidden tw:w-56 tw:rotate-3 tw:rounded-2xl tw:shadow-2xl tw:md:block">
                  <img src={s.img} alt={s.alt} width="900" height="1273" loading="lazy" className="tw:w-full" />
                </div>
              ) : (
                <s.icon className="tw:mx-auto tw:hidden tw:text-[9rem] tw:opacity-25 tw:md:block" />
              )}
            </div>
          </div>
        ))}
      </div>
      <button className="carousel-control-prev tw:w-14" type="button" data-bs-target="#ahc-highlights" data-bs-slide="prev">
        <span className="carousel-control-prev-icon" aria-hidden="true" />
        <span className="visually-hidden">Previous slide</span>
      </button>
      <button className="carousel-control-next tw:w-14" type="button" data-bs-target="#ahc-highlights" data-bs-slide="next">
        <span className="carousel-control-next-icon" aria-hidden="true" />
        <span className="visually-hidden">Next slide</span>
      </button>
      <p className="tw:sr-only" aria-live={playing ? "off" : "polite"}>Slide {active + 1} of {slides.length}: {slides[active].title}</p>
    </section>
  );
}

/** Sliding program ticker. Pauses on hover or focus, and has its own pause button (WCAG 2.2.2). */
function Ticker() {
  const [paused, setPaused] = useState(false);
  return (
    <div className={cx("marquee-pause tw:relative tw:overflow-hidden tw:bg-night tw:py-4 tw:pr-14 tw:text-paper tw:motion-reduce:pr-0", paused && "is-paused")}>
      {/* role="list": Safari drops list semantics from flex lists without it. With reduced motion
          the list stands still and wraps instead, without the second (looping) copy. */}
      <ul role="list" aria-label="Programs we offer" className="tw:flex tw:w-max tw:gap-10 tw:motion-safe:animate-marquee tw:motion-reduce:w-auto tw:motion-reduce:flex-wrap tw:motion-reduce:justify-center tw:motion-reduce:gap-x-8 tw:motion-reduce:gap-y-2 tw:motion-reduce:px-4">
        {[...ticker, ...ticker].map(([I, t], i) => (
          <li key={i} className={cx("tw:flex tw:shrink-0 tw:items-center tw:gap-2 tw:text-sm tw:font-semibold tw:uppercase tw:tracking-wider", i >= ticker.length && "tw:motion-reduce:hidden")} aria-hidden={i >= ticker.length || undefined}>
            <I className="tw:text-leaf" /> {t} <span className="tw:ml-8 tw:text-leaf/60" aria-hidden="true">✦</span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play program ticker" : "Pause program ticker"}
        className="tw:absolute tw:inset-y-0 tw:right-0 tw:flex tw:w-12 tw:items-center tw:justify-center tw:bg-night tw:text-paper tw:transition tw:hover:text-leaf tw:motion-reduce:hidden">
        {paused ? <IcPlay /> : <IcPause />}
      </button>
    </div>
  );
}

export default function Home() {
  useTitle(null);
  const programs = useResource("/programs?active=true");
  const events = useResource(`/events?date_gte=${todayISO()}&_sort=date&_order=asc&_limit=3`);
  const enrollments = useResource("/enrollments?status=enrolled");
  const featured = (programs.data ?? []).filter((p) => ["english-tuition", "digital-marketing", "hiking-club"].includes(p.slug));

  return (
    <>
      <Hero />

      <Ticker />

      {/* Pillars */}
      <section className="tw:py-20">
        <Container>
          <SectionTitle center eyebrow="What we do" title="Learn, earn and connect" subtitle="Three program areas, one welcoming community in Ngong." />
          <div className="tw:grid tw:gap-5 tw:md:grid-cols-3">
            {Object.entries(CATEGORIES).map(([key, c]) => {
              const I = pillarIcons[key];
              return (
                <Link key={key} data-reveal to={`/programs?category=${key}`} className="lift tw:group tw:rounded-3xl tw:border tw:border-ink/10 tw:bg-surface tw:p-7 tw:hover:border-rust/40">
                  <span className={cx("icon-pop tw:flex tw:h-14 tw:w-14 tw:items-center tw:justify-center tw:rounded-2xl tw:text-2xl", c.color)}><I /></span>
                  <h3 className="tw:mt-5 tw:text-2xl tw:font-semibold tw:transition tw:group-hover:text-rust">{c.label}</h3>
                  <p className="tw:mt-2 tw:text-sm tw:leading-relaxed tw:text-ink/70">{c.blurb}</p>
                  <p className="tw:mt-5 tw:inline-flex tw:items-center tw:gap-2 tw:text-sm tw:font-semibold tw:text-rust">See {c.label.toLowerCase()} programs <IcArrowRight className="nudge" /></p>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Director + international community */}
      <section className="tw:pb-20">
        <Container className="tw:grid tw:gap-6 tw:lg:grid-cols-2">
          <Link to="/about#director" data-reveal="left" className="lift tw:group tw:flex tw:flex-col tw:items-center tw:gap-6 tw:rounded-3xl tw:bg-sage-100 tw:p-7 tw:text-center tw:sm:flex-row tw:sm:text-left">
            <Photo name="director-01-official-headshot" sizes="11rem" position="center 25%" className="tw:shrink-0" imgClassName="tw:h-40 tw:w-40 tw:rounded-full tw:object-cover tw:ring-4 tw:ring-surface tw:sm:h-44 tw:sm:w-44" />
            <div>
              <Eyebrow>Meet the Director</Eyebrow>
              <h2 className="tw:mt-2 tw:text-2xl tw:font-semibold tw:leading-snug tw:sm:text-3xl">Leading AHC in Ngong and Marsabit</h2>
              <p className="tw:mt-2 tw:text-sm tw:text-ink/70">Tuition, digital skills and community programmes, led by our Director.</p>
              <p className="tw:mt-4 tw:inline-flex tw:items-center tw:gap-2 tw:text-sm tw:font-semibold tw:text-rust">Read more <IcArrowRight className="nudge" /></p>
            </div>
          </Link>
          <Link to="/about#community" data-reveal="right" className="lift tw:group tw:overflow-hidden tw:rounded-3xl tw:bg-surface tw:ring-1 tw:ring-ink/10">
            <Photo name="intl-02-director-with-partner-laughing" sizes="(min-width: 1024px) 36rem, 100vw" position="50% 80%" imgClassName="tw:aspect-[16/9] tw:w-full tw:object-cover" />
            <div className="tw:p-6">
              <Eyebrow>A global community</Eyebrow>
              <h2 className="tw:mt-2 tw:text-2xl tw:font-semibold tw:leading-snug">Partners and friends from around the world</h2>
              <p className="tw:mt-3 tw:inline-flex tw:items-center tw:gap-2 tw:text-sm tw:font-semibold tw:text-rust">See our community <IcArrowRight className="nudge" /></p>
            </div>
          </Link>
        </Container>
      </section>

      {/* Featured programs */}
      <section className="tw:bg-sage-100 tw:py-20 tw:transition-colors tw:duration-500">
        <Container>
          <div className="tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
            <SectionTitle eyebrow="Popular right now" title="Featured programs" />
            <ButtonLink to="/programs" variant="outline" className="tw:mb-10">All programs <IcArrowRight className="nudge" /></ButtonLink>
          </div>
          <div className="tw:grid tw:gap-6 tw:md:grid-cols-3">
            {featured.map((p) => <ProgramCard key={p.id} program={p} seats={seatsLeft(p, enrollments.data ?? [])} />)}
          </div>
        </Container>
      </section>

      {/* Life at AHC — Bootstrap carousel */}
      <section className="tw:py-20">
        <Container>
          <SectionTitle eyebrow="Life at AHC" title="More than a classroom" subtitle="Swipe through what's happening around Kony House." />
          <div data-reveal="zoom"><Highlights /></div>
        </Container>
      </section>

      {/* How it works */}
      <section className="tw:bg-sage-50 tw:py-20">
        <Container>
          <SectionTitle center eyebrow="Joining is simple" title="From question to class in three steps" />
          <ol className="tw:grid tw:gap-5 tw:md:grid-cols-3">
            {[
              [IcListChecks, "Pick a program", "Browse schedules, fees and seats left — no need to call first."],
              [IcSend, "Send a request", "Fill a short form with your name, phone and the learner's level."],
              [IcPhoneCall, "We confirm in 24 hours", "Our team calls or WhatsApps you to confirm and welcome you in."],
            ].map(([I, t, d], i) => (
              <li key={t} data-reveal className="lift tw:group tw:relative tw:overflow-hidden tw:rounded-3xl tw:bg-surface tw:p-7 tw:ring-1 tw:ring-ink/10">
                <span className="tw:absolute tw:right-6 tw:top-5 tw:font-display tw:text-5xl tw:font-semibold tw:text-sage-300 tw:transition tw:duration-500 tw:motion-safe:group-hover:scale-125 tw:group-hover:text-rust/40">{i + 1}</span>
                <I className="icon-pop tw:h-8 tw:w-8 tw:text-rust" />
                <h3 className="tw:mt-4 tw:text-xl tw:font-semibold">{t}</h3>
                <p className="tw:mt-2 tw:text-sm tw:text-ink/70">{d}</p>
                <span className="tw:absolute tw:bottom-0 tw:left-0 tw:h-1 tw:w-0 tw:bg-rust-fill tw:transition-all tw:duration-500 tw:motion-safe:group-hover:w-full" aria-hidden />
              </li>
            ))}
          </ol>
          <div data-reveal className="tw:mt-10 tw:text-center"><ButtonLink to="/enroll" size="lg">Start your enrollment request <IcArrowRight className="nudge" /></ButtonLink></div>
        </Container>
      </section>

      {/* Testimonial video */}
      <section className="tw:py-20">
        <Container className="tw:grid tw:items-center tw:gap-10 tw:md:grid-cols-[minmax(0,360px)_1fr] tw:lg:gap-16">
          <div data-reveal="left"><TestimonialVideo /></div>
          <div data-reveal="right">
            <Eyebrow>In their words</Eyebrow>
            <h2 className="tw:mt-3 tw:text-3xl tw:font-semibold tw:leading-tight tw:sm:text-4xl">What learners say</h2>
            <p className="tw:mt-4 tw:max-w-lg tw:text-lg tw:leading-relaxed tw:text-ink/75">Grace, a Form 3 student, talks about how tuition at Afro Heritage Consultancies helped her.</p>
            <div className="tw:mt-8 tw:flex tw:flex-wrap tw:gap-3">
              <ButtonLink to="/programs?category=education">See tuition programs <IcArrowRight className="nudge" /></ButtonLink>
              <ButtonLink to="/enroll" variant="outline">Enrol now</ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      {/* Events */}
      <section className="tw:py-20">
        <Container>
          <div className="tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
            <SectionTitle eyebrow="What's on" title="Upcoming events" subtitle="Hikes, photo walks, workshops and tuition intakes." />
            <ButtonLink to="/events" variant="outline" className="tw:mb-10"><IcCalendarDays /> All events</ButtonLink>
          </div>
          <div className="tw:grid tw:gap-5">
            {(events.data ?? []).map((e) => <EventCard key={e.id} event={e} />)}
            {events.data?.length === 0 && <p className="tw:text-ink/70">New events are coming soon — follow us on WhatsApp for updates.</p>}
          </div>
        </Container>
      </section>

      {/* Tech Hub: the way into the Tech Hub's own pages */}
      <section aria-labelledby="home-techhub" className="tw:py-16">
        <Container>
          <div data-reveal className="tw:grid tw:items-center tw:gap-8 tw:overflow-hidden tw:bg-black tw:p-7 tw:text-white tw:sm:p-10 tw:lg:grid-cols-[1.2fr_1fr] tw:lg:p-12">
            <div>
              <AhcBlocks inverse />
              <h2 id="home-techhub" className="tw:mt-6 tw:text-3xl tw:font-semibold tw:leading-tight tw:sm:text-4xl">The AHC Tech Hub</h2>
              <p className="tw:mt-3 tw:max-w-lg tw:text-white/85">Websites, design, marketing, photography, coding classes, IT support and printing, all at Kony House.</p>
              <Link to="/tech-hub" className="tw:mt-7 tw:inline-flex tw:min-h-12 tw:items-center tw:gap-2 tw:bg-[#f5c400] tw:px-5 tw:font-bold tw:text-black tw:hover:underline">Explore the Tech Hub <IcArrowRight className="nudge" /></Link>
            </div>
            <Photo name="digital-skills-04-video-presenting" sizes="(min-width: 1024px) 30rem, 100vw" imgClassName="tw:aspect-[3/2] tw:w-full tw:object-cover" />
          </div>
        </Container>
      </section>

      {/* Gallery strip */}
      <section aria-labelledby="home-gallery" className="tw:pb-20">
        <Container>
          <div className="tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
            <SectionTitle eyebrow="Gallery" title="Moments from AHC" />
            <ButtonLink to="/gallery" variant="outline" className="tw:mb-10">See the gallery <IcArrowRight className="nudge" /></ButtonLink>
          </div>
          <ul className="tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-3">
            {["tuition-02-two-learners-smiling", "director-action-03-handing-out-books", "intl-05-academic-procession-scholars", "community-02-team-laughing", "hero-03-smiling-student", "intl-01-volunteer-visit-national-museum"]
              .filter((n) => GALLERY.some((g) => g.name === n))
              .map((n) => (
                <li key={n} className="tw:overflow-hidden tw:rounded-2xl">
                  <Photo name={n} sizes="(min-width: 768px) 23rem, 50vw" imgClassName="tw:aspect-[3/2] tw:w-full tw:object-cover" />
                </li>
              ))}
          </ul>
        </Container>
      </section>

      {/* Past papers */}
      <section className="tw:bg-sage-100 tw:py-16 tw:transition-colors tw:duration-500">
        <Container className="tw:flex tw:flex-col tw:gap-6 tw:md:flex-row tw:md:items-center tw:md:justify-between">
          <div data-reveal="left">
            <Eyebrow>Free downloads</Eyebrow>
            <h2 className="tw:mt-3 tw:text-3xl tw:font-semibold tw:leading-tight tw:sm:text-4xl">Past papers & revision</h2>
            <p className="tw:mt-3 tw:max-w-xl tw:text-ink/70">Exam papers, topical questions, marking schemes and notes for 8-4-4 Mathematics and Physics, Form 1 to 4.</p>
          </div>
          <ButtonLink to="/past-papers" size="lg" className="tw:shrink-0"><IcDownload /> Browse past papers</ButtonLink>
        </Container>
      </section>

      {/* Coworking */}
      <section className="tw:py-20">
        <Container className="tw:grid tw:items-center tw:gap-10 tw:overflow-hidden tw:rounded-[2rem] tw:bg-night tw:p-6 tw:text-paper tw:sm:p-10 tw:lg:grid-cols-[1.1fr_1fr] tw:lg:p-14">
          <div data-reveal="left">
            <Eyebrow color="tw:text-leaf">Kony House RM: B01</Eyebrow>
            <h2 className="tw:mt-3 tw:text-4xl tw:font-semibold tw:leading-tight">Coworking Office Workspace</h2>
            <p className="tw:mt-4 tw:text-paper/75">A calm, connected place to work, study or meet clients in Ngong.</p>
            <ul className="tw:mt-6 tw:grid tw:gap-3 tw:sm:grid-cols-2">
              {[[IcBookOpen, "Reading space"], [IcWifi, "24 hr Wi-Fi access"], [IcUsers, "Meeting space"], [IcCoffee, "Teas & coffees offered"], [IcClock, "7:30 a.m. – 6:30 p.m."]].map(([I, t]) => (
                <li key={t} className="tw:group tw:flex tw:items-center tw:gap-3"><span className="tw:flex tw:h-9 tw:w-9 tw:items-center tw:justify-center tw:rounded-xl tw:bg-leaf tw:text-night tw:transition tw:duration-300 tw:motion-safe:group-hover:rotate-12 tw:motion-safe:group-hover:scale-110"><I /></span>{t}</li>
              ))}
            </ul>
            <div className="tw:mt-8 tw:flex tw:flex-wrap tw:gap-3">
              <ButtonLink to="/programs/coworking-space" variant="sage">Book a space <IcArrowRight className="nudge" /></ButtonLink>
              <ButtonLink to={SITE.phoneHref} variant="outline" className="tw:border-paper/25 tw:text-paper tw:hover:border-leaf tw:hover:text-leaf">Call {SITE.phone}</ButtonLink>
            </div>
          </div>
          <div data-reveal="right" className="zoom tw:mx-auto tw:w-full tw:max-w-sm tw:rounded-2xl tw:shadow-2xl tw:transition tw:duration-500 tw:motion-safe:hover:rotate-0 tw:lg:rotate-2">
            <img src="/images/flyer-coworking.jpg" alt="Coworking Office Workspace flyer: reading space, 24 hr Wi-Fi, meeting space, open 7.30 a.m. to 6.30 p.m. at Kony House, Ngong" width="900" height="1273" loading="lazy" className="tw:w-full" />
          </div>
        </Container>
      </section>

      {/* FAQ — Bootstrap accordion */}
      <section className="tw:py-16">
        <Container className="tw:grid tw:gap-10 tw:lg:grid-cols-[1fr_1.4fr]">
          <div data-reveal="left">
            <Eyebrow>Good to know</Eyebrow>
            <h2 className="tw:mt-3 tw:text-3xl tw:font-semibold tw:sm:text-4xl">Questions parents and learners ask</h2>
            <p className="tw:mt-3 tw:text-ink/70">Can't find your answer? We reply fast on WhatsApp.</p>
            <ButtonLink to={whatsappLink()} variant="whatsapp" className="tw:mt-6"><IcWhatsapp /> Ask on WhatsApp</ButtonLink>
          </div>
          <div data-reveal="right" className="accordion" id="home-faq">
            {faqs.map(([q, a], i) => (
              <div key={q} className="accordion-item">
                <h3 className="accordion-header tw:font-sans">
                  <button className={cx("accordion-button", i !== 0 && "collapsed")} type="button" data-bs-toggle="collapse" data-bs-target={`#faq-${i}`} aria-expanded={i === 0} aria-controls={`faq-${i}`}>
                    {q}
                  </button>
                </h3>
                <div id={`faq-${i}`} className={cx("accordion-collapse collapse", i === 0 && "show")} data-bs-parent="#home-faq">
                  <div className="accordion-body tw:text-ink/75">{a}</div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Final CTA */}
      <section className="tw:pb-4">
        <Container>
          <div data-reveal="zoom" className="tw:group tw:relative tw:overflow-hidden tw:rounded-[2rem] tw:bg-rust-fill tw:px-6 tw:py-14 tw:text-center tw:text-white tw:sm:px-12">
            <div className="dots tw:pointer-events-none tw:absolute tw:inset-0 tw:opacity-30 tw:transition tw:duration-[2000ms] tw:motion-safe:group-hover:scale-110" aria-hidden />
            <h2 className="tw:relative tw:text-3xl tw:font-semibold tw:sm:text-4xl">Ready to start learning with AHC?</h2>
            <p className="tw:relative tw:mx-auto tw:mt-3 tw:max-w-xl tw:text-white/85">Send a request today and we'll get back to you within 24 hours.</p>
            <div className="tw:relative tw:mt-8 tw:flex tw:flex-wrap tw:justify-center tw:gap-3">
              <ButtonLink to="/enroll" variant="sage" size="lg">Enrol now <IcArrowRight className="nudge" /></ButtonLink>
              <ButtonLink to={whatsappLink()} variant="whatsapp" size="lg"><IcWhatsapp /> WhatsApp us</ButtonLink>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
