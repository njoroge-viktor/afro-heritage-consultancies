import { Link } from "react-router-dom";
import { IcCalendarDays, IcClock, IcMapPin, IcUsers } from "./icons";
import { Badge, cx } from "./ui";
import { Photo } from "./media";
import { KEEP_WATERMARK, PROGRAM_PHOTOS } from "../lib/media";
import { CATEGORIES, EVENT_TYPES, formatDate, formatFee, formatTime, safeUrl } from "../lib/site";

export function SeatsBadge({ seats, capacity }) {
  if (seats === null || seats === undefined) return null;
  if (seats === 0) return <Badge className="tw:bg-red-100 tw:text-red-700">Full — join waitlist</Badge>;
  const low = seats <= Math.max(3, Math.ceil(capacity * 0.2));
  return <Badge className={low ? "tw:bg-amber-100 tw:text-amber-800" : "tw:bg-sage-200 tw:text-sage-900"}><IcUsers className="tw:h-3 tw:w-3" />{seats} seat{seats === 1 ? "" : "s"} left</Badge>;
}

/** Thin category colour rule shown on cards without a photo. */
const CATEGORY_RULE = { education: "tw:bg-sage-400", digital: "tw:bg-rust-fill", community: "tw:bg-night tw:dark:bg-paper" };

/**
 * Program summary card: photo (if the program has one), category, title, summary, schedule
 * and fee. One link, on the title, stretched over the card (.card-link in index.css).
 * Pass headingAs="h2" where the card sits directly under the page's h1.
 */
export function ProgramCard({ program, seats, headingAs: Heading = "h3" }) {
  const cat = CATEGORIES[program.category];
  const photo = PROGRAM_PHOTOS[program.slug];
  return (
    <article className="card tw:flex tw:flex-col">
      {photo ? (
        <Photo name={photo} sizes="(min-width: 1024px) 23rem, (min-width: 640px) 50vw, 100vw" position={KEEP_WATERMARK.narrower} className="tw:mb-5" imgClassName="tw:aspect-[4/3] tw:w-full tw:rounded-2xl tw:object-cover" />
      ) : (
        <span aria-hidden="true" className={cx("tw:mb-5 tw:block tw:h-1.5 tw:w-16 tw:rounded-full", CATEGORY_RULE[program.category])} />
      )}
      <p className="tw:text-sm tw:font-semibold tw:text-rust">{cat?.label}</p>
      <Heading className="tw:mt-1 tw:text-2xl tw:font-semibold tw:leading-snug">
        <Link to={`/programs/${program.slug}`} className="card-link">{program.title}</Link>
      </Heading>
      <p className="tw:mt-2 tw:leading-relaxed tw:text-ink/75">{program.summary}</p>
      <dl className="tw:mt-4 tw:space-y-1.5 tw:text-sm tw:text-ink/80">
        <div className="tw:flex tw:gap-2"><dt className="tw:sr-only">Schedule</dt><IcClock className="tw:mt-0.5 tw:shrink-0 tw:text-rust" /><dd>{program.schedule}</dd></div>
        <div className="tw:flex tw:gap-2"><dt className="tw:sr-only">Duration</dt><IcCalendarDays className="tw:mt-0.5 tw:shrink-0 tw:text-rust" /><dd>{program.duration}</dd></div>
      </dl>
      <div className="tw:mt-auto tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3 tw:pt-5">
        <p className="tw:font-semibold">{formatFee(program.fee, program.feeUnit)}</p>
        <SeatsBadge seats={seats} capacity={program.capacity} />
      </div>
    </article>
  );
}

export function EventCard({ event, past = false }) {
  const d = new Date(`${event.date}T00:00:00`);
  const flyer = safeUrl(event.image);
  return (
    <article className={cx("tw:flex tw:gap-5 tw:border-t tw:border-ink/15 tw:pt-6 tw:sm:gap-7", past && "tw:grayscale")}>
      <div className={cx("tw:flex tw:h-20 tw:w-20 tw:shrink-0 tw:flex-col tw:items-center tw:justify-center tw:rounded-2xl tw:text-center", past ? "tw:bg-ink/10" : "tw:bg-sage-300 tw:text-ink")}>
        <span className="tw:text-xs tw:font-semibold ">{d.toLocaleDateString("en-KE", { month: "short" })}</span>
        <span className="tw:font-display tw:text-3xl tw:font-semibold tw:leading-none">{d.getDate()}</span>
        <span className="tw:text-[10px] tw:opacity-80">{d.getFullYear()}</span>
      </div>
      <div className="tw:min-w-0 tw:flex-1">
        <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
          <Badge className="tw:bg-rust/10 tw:text-rust">{EVENT_TYPES[event.type] ?? event.type}</Badge>
          {event.mode === "online" && <Badge className="tw:bg-sky-100 tw:text-sky-800">Online</Badge>}
          {Number(event.fee) === 0 && <Badge className="tw:bg-emerald-100 tw:text-emerald-800">Free</Badge>}
        </div>
        <h3 className="tw:mt-2 tw:text-2xl tw:font-semibold tw:leading-snug">{event.title}</h3>
        <p className="tw:mt-1 tw:max-w-2xl tw:text-ink/75">{event.description}</p>
        <p className="tw:mt-3 tw:flex tw:flex-wrap tw:gap-x-4 tw:gap-y-1 tw:text-sm tw:text-ink/70">
          <span className="tw:flex tw:items-center tw:gap-1.5"><IcCalendarDays className="tw:text-rust" />{formatDate(event.date)}</span>
          <span className="tw:flex tw:items-center tw:gap-1.5"><IcClock className="tw:text-rust" />{formatTime(event.startTime)} – {formatTime(event.endTime)}</span>
          <span className="tw:flex tw:items-center tw:gap-1.5"><IcMapPin className="tw:text-rust" />{event.location}</span>
        </p>
        <div className="tw:mt-4 tw:flex tw:flex-wrap tw:items-center tw:gap-4">
          {Number(event.fee) > 0 && <span className="tw:text-sm tw:font-semibold">{formatFee(event.fee)}</span>}
          {!past && <Link to={`/enroll?event=${event.id}`} className="tw:font-semibold tw:text-rust tw:underline tw:decoration-2 tw:underline-offset-4">Reserve a spot<span className="tw:sr-only">: {event.title}</span></Link>}
          {flyer && <a href={flyer} target="_blank" rel="noreferrer" className="tw:text-sm tw:font-medium tw:text-ink/70 tw:underline tw:underline-offset-4 tw:hover:text-ink">View flyer<span className="tw:sr-only">: {event.title} (opens in a new tab)</span></a>}
        </div>
      </div>
    </article>
  );
}
