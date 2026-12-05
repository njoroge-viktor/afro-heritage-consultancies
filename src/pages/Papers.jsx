import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { IcBookOpen, IcCircleCheck, IcDownload, IcGraduationCap, IcListChecks, IcSearch, IcStickyNote, IcX } from "../components/icons";
import { Badge, Button, ButtonLink, Container, ErrorState, Loading, SectionTitle, cx, inputClass, useTitle } from "../components/ui";
import { PAPER_TYPES, formatBytes, whatsappLink } from "../lib/site";

const PAGE = 24;
const typeIcon = { exam: IcGraduationCap, questions: IcListChecks, answers: IcCircleCheck, notes: IcStickyNote };

/** The catalogue is a static file (public/papers.json); the documents sit in public/papers/. */
function usePapers() {
  const [state, setState] = useState({ data: null, error: null });
  const load = useCallback(() => {
    setState({ data: null, error: null });
    fetch("/papers.json", { cache: "no-cache" })
      .then((r) => {
        if (!r.ok) throw new Error(`Couldn't load papers.json (${r.status})`);
        return r.json();
      })
      .then((data) => setState({ data, error: null }))
      .catch((error) => setState({ data: null, error }));
  }, []);
  useEffect(() => load(), [load]);
  return { ...state, reload: load };
}

/** `value`, once it has stopped changing for `ms` (so a live region isn't re-read on every keystroke). */
function useSettled(value, ms = 700) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

function PaperRow({ paper }) {
  const Icon = typeIcon[paper.type] ?? IcBookOpen;
  const details = [paper.format, paper.pages && `${paper.pages} page${paper.pages === 1 ? "" : "s"}`, formatBytes(paper.bytes)].filter(Boolean).join(" · ");
  return (
    <li className="tw:flex tw:flex-wrap tw:items-center tw:gap-4 tw:rounded-2xl tw:border tw:border-ink/10 tw:bg-surface tw:p-4 tw:transition tw:hover:border-rust/40 tw:sm:flex-nowrap tw:sm:p-5">
      <span className="tw:hidden tw:h-12 tw:w-12 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-xl tw:bg-sage-200 tw:text-xl tw:text-ink tw:sm:flex"><Icon /></span>
      <div className="tw:min-w-0 tw:flex-1 tw:basis-full tw:sm:basis-auto">
        <div className="tw:flex tw:flex-wrap tw:gap-1.5">
          <Badge className="tw:bg-rust/10 tw:text-rust">{PAPER_TYPES[paper.type]}</Badge>
          <Badge className="tw:bg-ink/5 tw:text-ink/75">{paper.subject}</Badge>
          <Badge className="tw:bg-ink/5 tw:text-ink/75">{paper.level}</Badge>
        </div>
        <h2 className="tw:mt-2 tw:font-sans tw:text-base tw:font-semibold tw:leading-snug">{paper.title}</h2>
        <p className="tw:mt-1 tw:text-xs tw:text-ink/70">{details}{paper.credit && <> · By {paper.credit}</>}</p>
      </div>
      <div className="tw:flex tw:shrink-0 tw:gap-2 tw:max-sm:w-full">
        {paper.format === "PDF" && (
          <a href={paper.file} target="_blank" rel="noreferrer" aria-label={`View ${paper.title} (${paper.subject}, opens in a new tab)`} className={cx(linkButton, "tw:border-2 tw:border-ink/15 tw:hover:border-rust tw:hover:text-rust")}>View</a>
        )}
        <a href={paper.file} download aria-label={`Download ${paper.title} (${paper.subject}, ${paper.format}, ${formatBytes(paper.bytes)})`} className={cx(linkButton, "tw:bg-rust-fill tw:text-white tw:hover:bg-rust-fill-hover")}><IcDownload /> Download</a>
      </div>
    </li>
  );
}
const linkButton = "tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-full tw:px-4 tw:py-2 tw:text-sm tw:font-semibold tw:transition tw:max-sm:flex-1";

/** Subjects shown as filter buttons, in this order. Files exist so far for Mathematics and Physics. */
const SUBJECTS = ["Mathematics", "Physics", "English", "Kiswahili", "Biology", "Chemistry", "History", "Geography", "Integrated Science", "Social Studies", "CRE", "Computer Studies", "Business Studies"];
/** Levels filter, grouped by system. "Form 1–4" papers count for every Form. */
const LEVEL_GROUPS = [
  ["Forms (8-4-4)", ["Form 1", "Form 2", "Form 3", "Form 4"]],
  ["Grades (CBE)", ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Grade 8", "Grade 9"]],
  ["Language", ["English", "Kiswahili", "French"]],
];
const matchesLevel = (paperLevel, level) => level === "all" || paperLevel === level || (paperLevel === "Form 1–4" && /^Form [1-4]$/.test(level));

export default function Papers() {
  useTitle("Resources");
  const [params, setParams] = useSearchParams();
  const { data, error, reload } = usePapers();
  const type = params.get("type") ?? "all";
  const subject = params.get("subject") ?? "all";
  const level = params.get("level") ?? "all";
  const q = params.get("q") ?? "";
  const [limit, setLimit] = useState(PAGE);

  const update = (key, value) => {
    setLimit(PAGE);
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!value || value === "all") next.delete(key);
      else next.set(key, value);
      return next;
    }, { replace: true });
  };
  const clear = () => {
    setLimit(PAGE);
    setParams({}, { replace: true });
  };

  // Everything except the type tab, so each tab can show how many files it holds.
  const matching = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (data ?? []).filter((p) => {
      if (subject !== "all" && p.subject !== subject) return false;
      if (!matchesLevel(p.level, level)) return false;
      const text = [p.title, p.subject, p.level, p.credit, PAPER_TYPES[p.type]].join(" ").toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [data, subject, level, q]);
  const shown = type === "all" ? matching : matching.filter((p) => p.type === type);
  const filtered = type !== "all" || subject !== "all" || level !== "all" || q !== "";
  const noneForSubject = subject !== "all" && !(data ?? []).some((p) => p.subject === subject);
  const summary = !data ? "" : shown.length ? `Showing ${Math.min(limit, shown.length)} of ${shown.length} file${shown.length === 1 ? "" : "s"}` : noneForSubject ? `${subject} resources are coming soon.` : "No resources match your search.";
  const announced = useSettled(summary);

  return (
    <Container className="tw:py-14">
      <SectionTitle as="h1" title="Resources" subtitle="Past papers, topical questions, marking schemes and revision notes. Free to download, no sign-up needed." />

      <search aria-label="Find resources">
      <div role="group" aria-label="Subject" className="tw:mb-5 tw:flex tw:flex-wrap tw:gap-2">
        {["all", ...SUBJECTS].map((s) => (
          <button key={s} type="button" aria-pressed={subject === s} onClick={() => update("subject", s)}
            className={cx("tw:rounded-full tw:px-4 tw:py-2 tw:text-sm tw:font-semibold tw:transition", subject === s ? "tw:bg-rust-fill tw:text-white" : "tw:bg-surface tw:text-ink/80 tw:ring-1 tw:ring-ink/15 tw:hover:ring-rust")}>
            {s === "all" ? "All subjects" : s}
          </button>
        ))}
      </div>
      <div className="tw:mb-4 tw:grid tw:gap-3 tw:sm:grid-cols-[1fr_16rem]">
        <div className="tw:relative">
          <IcSearch className="tw:absolute tw:left-4 tw:top-1/2 tw:-translate-y-1/2 tw:text-ink/60" />
          <input type="search" value={q} onChange={(e) => update("q", e.target.value)} placeholder="Search a topic, e.g. vectors" aria-label="Search resources" className={cx(inputClass, "tw:rounded-full tw:pl-11")} />
        </div>
        <select value={level} onChange={(e) => update("level", e.target.value)} aria-label="Level" className={cx(inputClass, "tw:rounded-full")}>
          <option value="all">All levels</option>
          {LEVEL_GROUPS.map(([group, options]) => (
            <optgroup key={group} label={group}>{options.map((l) => <option key={l}>{l}</option>)}</optgroup>
          ))}
        </select>
      </div>
      <div role="group" aria-label="Type of material" className="tw:mb-6 tw:flex tw:flex-wrap tw:gap-2">
        {[["all", "All"], ...Object.entries(PAPER_TYPES).filter(([k]) => data?.some((p) => p.type === k))].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={type === k} onClick={() => update("type", k)}
            className={cx("tw:rounded-full tw:px-4 tw:py-2 tw:text-sm tw:font-semibold tw:transition", type === k ? "tw:bg-ink tw:text-cream" : "tw:bg-surface tw:text-ink/75 tw:ring-1 tw:ring-ink/10 tw:hover:ring-rust")}>
            {l}{data && <span className="tw:ml-1.5 tw:font-normal">{k === "all" ? matching.length : matching.filter((p) => p.type === k).length}</span>}
          </button>
        ))}
      </div>
      </search>
      {/* Read out once the filters settle, not on every keystroke. */}
      <p className="tw:sr-only" role="status">{announced}</p>

      {error ? <ErrorState onRetry={reload} /> : !data ? <Loading /> : shown.length ? (
        <>
          <p className="tw:mb-4 tw:text-sm tw:text-ink/70">
            {summary}
            {filtered && <button type="button" onClick={clear} className="tw:ml-3 tw:inline-flex tw:items-center tw:gap-1 tw:font-semibold tw:text-rust"><IcX /> Clear filters</button>}
          </p>
          <ul className="tw:space-y-3">{shown.slice(0, limit).map((p) => <PaperRow key={p.id} paper={p} />)}</ul>
          {shown.length > limit && (
            <div className="tw:mt-8 tw:text-center"><Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>Show more</Button></div>
          )}
        </>
      ) : (
        <div className="tw:rounded-3xl tw:border tw:border-dashed tw:border-ink/20 tw:p-10 tw:text-center">
          <p className="tw:font-semibold">{summary}</p>
          {noneForSubject && <p className="tw:mt-1 tw:text-sm tw:text-ink/70">We're adding {subject} papers and notes. Ask us on WhatsApp if you need something now.</p>}
          <button type="button" onClick={clear} className="tw:mt-3 tw:inline-flex tw:items-center tw:gap-1 tw:text-sm tw:font-semibold tw:text-rust"><IcX /> Clear filters</button>
        </div>
      )}

      <div className="tw:mt-14 tw:flex tw:flex-col tw:gap-5 tw:rounded-3xl tw:bg-sage-100 tw:p-7 tw:sm:flex-row tw:sm:items-center tw:sm:justify-between">
        <div>
          <h2 className="tw:text-2xl tw:font-semibold">Stuck on a topic?</h2>
          <p className="tw:mt-1 tw:max-w-xl tw:text-sm tw:text-ink/70">Our tutors can work through these papers with you at Kony House.</p>
        </div>
        <ButtonLink to="/programs?category=education" className="tw:shrink-0">See tuition programs</ButtonLink>
      </div>
      <p className="tw:mt-6 tw:text-xs tw:leading-relaxed tw:text-ink/70">
        These materials belong to the teachers, schools and publishers who wrote them and are shared for private study. If you own one and would like it credited or removed,{" "}
        <a href={whatsappLink("Hello AHC, I'm writing about a document on your past papers page.")} target="_blank" rel="noreferrer" className="tw:underline tw:underline-offset-4">tell us on WhatsApp</a>.
      </p>
    </Container>
  );
}
