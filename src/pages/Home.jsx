import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Carousel } from "bootstrap";
import {
  IcBookOpen, IcCalendarDays, IcChevronLeft, IcChevronRight, IcDownload, IcMountain, IcPause, IcPlay, IcVideo, IcWhatsapp,
} from "../components/icons";
import { ButtonLink, Container, cx, useTitle } from "../components/ui";
import { EventCard, ProgramCard } from "../components/cards";
import { Photo, TestimonialVideo } from "../components/media";
import { LogoSystem, SpaceBackdrop } from "../components/SpaceScene";
import { AhcBlocks } from "../components/AhcBlocks";
import { seatsLeft, useResource } from "../lib/api";
import { CATEGORIES, SITE, todayISO, whatsappLink } from "../lib/site";

const pillarIcons = { education: IcBookOpen, digital: IcVideo, community: IcMountain };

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
          <p className="tw:text-xs tw:font-semibold tw:text-white">Community education in Ngong and Marsabit, Kenya</p>
          <h1 className="tw:mt-4 tw:text-4xl tw:font-semibold tw:leading-[1.05] tw:sm:text-6xl tw:xl:text-7xl">
            Touching Minds,<br /><span className="tw:italic tw:text-leaf">Educating Hearts</span>
          </h1>
          <p className="tw:mt-5 tw:text-base tw:leading-relaxed tw:text-white tw:sm:text-lg">
            Quality tuition, practical digital skills and community programs that help learners and families <b>learn, earn and connect</b>.
          </p>
          <div className="tw:mt-7 tw:flex tw:flex-wrap tw:gap-3 tw:[text-shadow:none]">
            <ButtonLink to="/enroll" size="lg">Enrol now</ButtonLink>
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

const STEPS = [
  ["Pick a program", "Browse schedules, fees and seats left. No need to call first."],
  ["Send a request", "A short form: your name, phone and the learner's level."],
  ["We confirm within 24 hours", "Our team calls or WhatsApps you to agree the details and welcome you in."],
];

const PEOPLE_PHOTOS = ["tuition-02-two-learners-smiling", "director-action-03-handing-out-books", "community-02-team-laughing", "intl-05-academic-procession-scholars"];

export default function Home() {
  useTitle(null);
  const programs = useResource("/programs?active=true");
  const events = useResource(`/events?date_gte=${todayISO()}&_sort=date&_order=asc&_limit=3`);
  const enrollments = useResource("/enrollments?status=enrolled");
  const featured = (programs.data ?? []).filter((p) => ["english-tuition", "digital-marketing", "hiking-club"].includes(p.slug));

  return (
    <>
      <Hero />

      {/* What we do: the three program areas */}
      <section aria-labelledby="home-areas" className="tw:py-20 tw:sm:py-24">
        <Container>
          <div className="tw:mb-12 tw:max-w-3xl">
            <h2 id="home-areas" className="display-2">Learn, earn and connect</h2>
            <p className="tw:mt-4 tw:text-lg tw:leading-relaxed tw:text-ink/75">Three program areas and one community, at Kony House in Ngong.</p>
          </div>
          <ul className="tw:grid tw:gap-x-10 tw:gap-y-12 tw:md:grid-cols-3">
            {Object.entries(CATEGORIES).map(([key, c]) => {
              const I = pillarIcons[key];
              return (
                <li key={key}>
                  <Link to={`/programs?category=${key}`} className="tw:group tw:block">
                    <span aria-hidden="true" className={cx("tw:flex tw:h-14 tw:w-14 tw:items-center tw:justify-center tw:rounded-2xl tw:text-2xl", c.color)}><I /></span>
                    <h3 className="tw:mt-6 tw:text-3xl tw:font-semibold tw:group-hover:text-rust">{c.label}</h3>
                    <p className="tw:mt-3 tw:leading-relaxed tw:text-ink/75">{c.blurb}</p>
                    <p className="tw:mt-4 tw:font-semibold tw:text-rust tw:underline tw:decoration-2 tw:underline-offset-4 tw:decoration-rust/30 tw:group-hover:decoration-rust">See {c.label.toLowerCase()} programs</p>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="tw:mt-14 tw:flex tw:flex-wrap tw:items-center tw:gap-x-3 tw:gap-y-1 tw:border-t tw:border-ink/10 tw:pt-6 tw:text-ink/80">
            <IcDownload className="tw:text-rust" /> Revising for exams?
            <Link to="/past-papers" className="tw:font-semibold tw:text-rust tw:underline tw:underline-offset-4">Free past papers and marking schemes</Link>
            for 8-4-4 Mathematics and Physics.
          </p>
        </Container>
      </section>

      {/* Featured programs */}
      <section aria-labelledby="home-featured" className="tw:bg-sage-100 tw:py-20 tw:sm:py-24">
        <Container>
          <div className="tw:mb-12 tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
            <h2 id="home-featured" className="display-2">Popular this term</h2>
            <ButtonLink to="/programs" variant="outline">All programs</ButtonLink>
          </div>
          <div className="tw:grid tw:gap-x-8 tw:gap-y-12 tw:md:grid-cols-3">
            {featured.map((p) => <ProgramCard key={p.id} program={p} seats={seatsLeft(p, enrollments.data ?? [])} />)}
          </div>
        </Container>
      </section>

      {/* How joining works: a real sequence, so it is numbered */}
      <section aria-labelledby="home-steps" className="tw:py-20 tw:sm:py-24">
        <Container className="tw:grid tw:gap-12 tw:lg:grid-cols-[1fr_1.6fr] tw:lg:gap-20">
          <div>
            <h2 id="home-steps" className="display-2">From question to class in three steps</h2>
            <ButtonLink to="/enroll" size="lg" className="tw:mt-8">Start your enrollment request</ButtonLink>
          </div>
          <ol className="tw:grid tw:gap-8">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="tw:grid tw:grid-cols-[3.5rem_1fr] tw:gap-x-5 tw:border-t tw:border-ink/15 tw:pt-6">
                <span aria-hidden="true" className="tw:font-display tw:text-5xl tw:font-semibold tw:leading-none tw:text-rust">{i + 1}</span>
                <div>
                  <h3 className="tw:text-2xl tw:font-semibold">{t}</h3>
                  <p className="tw:mt-2 tw:text-ink/75">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* A learner in her own words */}
      <section aria-labelledby="home-voice" className="tw:bg-sage-300 tw:py-20 tw:text-ink tw:sm:py-24">
        <Container className="tw:grid tw:items-center tw:gap-12 tw:md:grid-cols-[minmax(0,340px)_1fr] tw:lg:gap-20">
          <TestimonialVideo />
          <div>
            <h2 id="home-voice" className="display-2">“I've been coming here at Afro Heritage Consultancies for tuition.”</h2>
            <p className="tw:mt-5 tw:max-w-lg tw:text-xl tw:leading-relaxed">Grace, a Form 3 student, talks about how tuition at Afro Heritage Consultancies helped her.</p>
            <ButtonLink to="/programs?category=education" variant="dark" className="tw:mt-8">See tuition programs</ButtonLink>
          </div>
        </Container>
      </section>

      {/* Events */}
      <section aria-labelledby="home-events" className="tw:py-20 tw:sm:py-24">
        <Container>
          <div className="tw:mb-12 tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
            <div className="tw:max-w-3xl">
              <h2 id="home-events" className="display-2">Coming up</h2>
              <p className="tw:mt-4 tw:text-lg tw:text-ink/75">Hikes, photo walks, workshops and tuition intakes.</p>
            </div>
            <ButtonLink to="/events" variant="outline"><IcCalendarDays /> All events</ButtonLink>
          </div>
          <div className="tw:grid tw:gap-5">
            {(events.data ?? []).map((e) => <EventCard key={e.id} event={e} />)}
            {events.data?.length === 0 && <p className="tw:text-ink/70">New events are on their way. Follow us on WhatsApp to hear first.</p>}
          </div>
        </Container>
      </section>

      {/* The people of AHC: the Director, the community and the gallery */}
      <section aria-labelledby="home-people" className="tw:bg-sage-100 tw:py-20 tw:sm:py-24">
        <Container className="tw:grid tw:items-start tw:gap-12 tw:lg:grid-cols-[1fr_1.15fr] tw:lg:gap-16">
          <div>
            <h2 id="home-people" className="display-2">The people of AHC</h2>
            <p className="tw:mt-4 tw:text-lg tw:leading-relaxed tw:text-ink/75">Our Director leads tuition, digital skills and community work in Ngong and Marsabit, with tutors, volunteers and partners from Kenya and around the world.</p>
            <div className="tw:mt-8 tw:flex tw:items-center tw:gap-5">
              <Photo name="director-01-official-headshot" sizes="6rem" position="center 25%" className="tw:shrink-0" imgClassName="tw:h-24 tw:w-24 tw:rounded-full tw:object-cover" />
              <p><Link to="/about#director" className="tw:font-semibold tw:text-rust tw:underline tw:underline-offset-4">Meet our Director</Link><br /><Link to="/about#team" className="tw:font-semibold tw:text-rust tw:underline tw:underline-offset-4">Meet the team</Link></p>
            </div>
            <ButtonLink to="/gallery" variant="outline" className="tw:mt-8">See the gallery</ButtonLink>
          </div>
          <ul className="tw:grid tw:grid-cols-2 tw:gap-3">
            {PEOPLE_PHOTOS.map((n) => (
              <li key={n} className="tw:overflow-hidden tw:rounded-2xl">
                <Photo name={n} sizes="(min-width: 1024px) 18rem, 50vw" imgClassName="tw:aspect-[3/2] tw:w-full tw:object-cover" />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Tech Hub: the way into the Tech Hub's own pages */}
      <section aria-labelledby="home-techhub" className="tw:py-20 tw:sm:py-24">
        <Container>
          <div className="tw:grid tw:items-center tw:gap-8 tw:overflow-hidden tw:bg-black tw:p-7 tw:text-white tw:sm:p-10 tw:lg:grid-cols-[1.2fr_1fr] tw:lg:p-12">
            <div>
              <AhcBlocks inverse />
              <h2 id="home-techhub" className="display-2 tw:mt-6">The AHC Tech Hub</h2>
              <p className="tw:mt-4 tw:max-w-lg tw:text-lg tw:text-white/85">Websites, design, marketing, photography, coding classes, IT support and printing, all at Kony House.</p>
              <Link to="/tech-hub" className="tw:mt-7 tw:inline-flex tw:min-h-12 tw:items-center tw:gap-2 tw:bg-[#f5c400] tw:px-5 tw:font-bold tw:text-black tw:hover:underline">Explore the Tech Hub</Link>
            </div>
            <Photo name="digital-skills-04-video-presenting" sizes="(min-width: 1024px) 30rem, 100vw" imgClassName="tw:aspect-[3/2] tw:w-full tw:object-cover" />
          </div>
        </Container>
      </section>

      {/* FAQ — Bootstrap accordion */}
      <section aria-labelledby="home-faq-title" className="tw:pb-20 tw:sm:pb-24">
        <Container className="tw:grid tw:gap-10 tw:lg:grid-cols-[1fr_1.4fr] tw:lg:gap-16">
          <div>
            <h2 id="home-faq-title" className="display-2">Questions parents and learners ask</h2>
            <p className="tw:mt-4 tw:text-lg tw:text-ink/75">Can't find your answer? We reply fast on WhatsApp.</p>
            <ButtonLink to={whatsappLink()} variant="whatsapp" className="tw:mt-6"><IcWhatsapp /> Ask on WhatsApp</ButtonLink>
          </div>
          <div className="accordion" id="home-faq">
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
    </>
  );
}
