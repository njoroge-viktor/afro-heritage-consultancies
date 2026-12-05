import { useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IcCircleCheck } from "./icons";
import { IcWhatsapp } from "./icons";
import { Button, Field, btn, focusFirstInvalid, inputClass, useToast } from "./ui";
import { submitEnrollment, submitMessage } from "../lib/api";
import { CATEGORIES, SITE, formatDate, todayISO, validPhone, whatsappLink } from "../lib/site";

/*
 * Visitor forms. A request is saved on the server (it shows up in the admin dashboard);
 * the visitor can then also send it on WhatsApp. Nothing typed here is stored in the
 * browser, so names and phone numbers aren't left behind on shared computers.
 */

/** The success panel replaces the form and its focused button: focus it so the next step is read out. */
const focusOnMount = (el) => el?.focus();

/** Spam trap: hidden from people and screen readers, so only bots fill it in (the server drops those). */
function SpamTrap({ value, onChange }) {
  const id = useId();
  return (
    <div aria-hidden="true" className="tw:sr-only">
      <label htmlFor={id}>Leave this empty</label>
      <input id={id} name="website" tabIndex={-1} autoComplete="off" value={value} onChange={onChange} />
    </div>
  );
}

/** Shown under the button when sending fails: the WhatsApp message is the way through. */
function SendFailed({ error, link }) {
  return (
    <p role="alert" className="tw:rounded-2xl tw:border tw:border-red-500/30 tw:bg-red-500/10 tw:p-4 tw:text-sm">
      {error} <a href={link} target="_blank" rel="noreferrer" className="tw:font-semibold tw:underline">Send it on WhatsApp instead</a>.
    </p>
  );
}

/**
 * Enrollment request form → prepared WhatsApp message.
 * value of the "Program or event" select is "p:<id>" or "e:<id>".
 */
export function EnrollmentForm({ programs = [], events = [], initial = "", compact = false, doneHeadingAs: DoneHeading = "h3" }) {
  const toast = useToast();
  const [f, setF] = useState({ name: "", phone: "", target: initial, learnerLevel: "", message: "", website: "" });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(null);
  const [done, setDone] = useState(null);

  const activePrograms = programs.filter((p) => p.active);
  const upcoming = events.filter((e) => e.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date));
  const [kind, rawId] = f.target.split(":");
  const id = Number(rawId);
  const program = kind === "p" ? programs.find((p) => p.id === id) : kind === "e" ? programs.find((p) => p.id === events.find((e) => e.id === id)?.programId) : null;
  const event = kind === "e" ? events.find((e) => e.id === id) : null;
  const levels = useMemo(() => program?.levels ?? [], [program]);

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value, ...(k === "target" ? { learnerLevel: "" } : {}) }));

  const validate = () => {
    const er = {};
    if (f.name.trim().length < 2) er.name = "Please enter the full name.";
    if (!validPhone(f.phone)) er.phone = "Enter a valid phone number, e.g. 0712 345 678 or +254 712 345 678.";
    if (!f.target) er.target = "Choose a program or event.";
    if (levels.length && !f.learnerLevel) er.learnerLevel = "Choose a level.";
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    if (!validate()) return focusFirstInvalid(e.currentTarget);
    const what = event ? `${event.title} (${formatDate(event.date)})` : program?.title;
    const text = [
      "Hello Afro Heritage Consultancies, I'd like to enrol.",
      "",
      `Name: ${f.name.trim()}`,
      `Phone: ${f.phone.trim()}`,
      `${event ? "Event" : "Program"}: ${what}`,
      f.learnerLevel && `Level: ${f.learnerLevel}`,
      f.message.trim() && `Message: ${f.message.trim()}`,
    ].filter((x) => x !== false && x !== "").join("\n");
    const link = whatsappLink(text);
    setSending(true);
    setFailed(null);
    try {
      await submitEnrollment(f);
      setDone({ name: f.name.trim().split(" ")[0], what, link });
      toast({ tone: "success", title: "Request sent", desc: "AHC has your request." });
    } catch (err) {
      setFailed({ error: err.message, link });
    } finally {
      setSending(false);
    }
  };

  if (done)
    return (
      <div ref={focusOnMount} tabIndex={-1} className="tw:rounded-3xl tw:border tw:border-emerald-500/30 tw:bg-emerald-500/10 tw:p-8 tw:text-center">
        <IcCircleCheck className="tw:mx-auto tw:h-12 tw:w-12 tw:text-emerald-600" />
        <DoneHeading className="tw:mt-4 tw:text-2xl tw:font-semibold">Thank you, {done.name}!</DoneHeading>
        <p className="tw:mt-2 tw:text-ink/70">Your request for <b>{done.what}</b> has reached AHC. We'll call or WhatsApp you within 24 hours to confirm.</p>
        <div className="tw:mt-6 tw:flex tw:flex-col tw:items-center tw:gap-3">
          <p className="tw:text-sm tw:text-ink/70">Want a quicker reply? Send it to us on WhatsApp too.</p>
          <a href={done.link} target="_blank" rel="noreferrer" className={btn("whatsapp")}><IcWhatsapp /> Also message us on WhatsApp</a>
          <Button variant="ghost" size="sm" onClick={() => { setDone(null); setF({ name: "", phone: "", target: "", learnerLevel: "", message: "", website: "" }); }}>Start a new request</Button>
        </div>
      </div>
    );

  return (
    <form noValidate onSubmit={submit} className="tw:space-y-4" aria-label="Enrollment request">
      <div className={compact ? "tw:space-y-4" : "tw:grid tw:gap-4 tw:sm:grid-cols-2"}>
        <Field label="Full name" htmlFor="en-name" required error={errors.name} hint="Parent/guardian name if enrolling a child">
          <input id="en-name" autoComplete="name" value={f.name} onChange={set("name")} placeholder="e.g. Grace Wanjiru" className={inputClass} />
        </Field>
        <Field label="Phone / WhatsApp" htmlFor="en-phone" required error={errors.phone}>
          <input id="en-phone" type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} placeholder="0712 345 678" className={inputClass} />
        </Field>
      </div>
      <Field label="Program or event" htmlFor="en-target" required error={errors.target}>
        <select id="en-target" value={f.target} onChange={set("target")} className={inputClass}>
          <option value="">Select…</option>
          {Object.entries(CATEGORIES).map(([key, c]) => {
            const items = activePrograms.filter((p) => p.category === key);
            return items.length ? (
              <optgroup key={key} label={c.label}>
                {items.map((p) => <option key={p.id} value={`p:${p.id}`}>{p.title}</option>)}
              </optgroup>
            ) : null;
          })}
          {upcoming.length > 0 && (
            <optgroup label="Upcoming events">
              {upcoming.map((e) => <option key={e.id} value={`e:${e.id}`}>{e.title} — {formatDate(e.date, { day: "numeric", month: "short" })}</option>)}
            </optgroup>
          )}
        </select>
      </Field>
      {levels.length > 0 && (
        <Field label="Learner level" htmlFor="en-level" required error={errors.learnerLevel}>
          <select id="en-level" value={f.learnerLevel} onChange={set("learnerLevel")} className={inputClass}>
            <option value="">Select level…</option>
            {levels.map((l) => <option key={l}>{l}</option>)}
          </select>
        </Field>
      )}
      <Field label="Message (optional)" htmlFor="en-msg" hint="Learner's name, preferred days, questions…">
        <textarea id="en-msg" rows={compact ? 3 : 4} value={f.message} onChange={set("message")} placeholder="Anything we should know?" className={inputClass} />
      </Field>
      <SpamTrap value={f.website} onChange={set("website")} />
      {failed && <SendFailed {...failed} />}
      <Button type="submit" size="lg" disabled={sending} className="tw:w-full tw:sm:w-auto">{sending ? "Sending…" : "Send enrollment request"}</Button>
      <p className="tw:text-xs tw:text-ink/70">No payment needed now. We'll confirm the schedule and fees with you first. See our <Link to="/about#privacy" className="tw:underline">privacy note</Link>.</p>
    </form>
  );
}

/** Contact form → saved for AHC, then optionally sent on WhatsApp */
export function ContactForm() {
  const toast = useToast();
  const [f, setF] = useState({ name: "", phone: "", email: "", subject: "", message: "", website: "" });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(null);
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const er = {};
    if (f.name.trim().length < 2) er.name = "Please enter your name.";
    if (!validPhone(f.phone) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) er.phone = "Add a valid phone number or email so we can reply.";
    if (f.message.trim().length < 5) er.message = "Please write a short message.";
    setErrors(er);
    if (Object.keys(er).length) return focusFirstInvalid(e.currentTarget);
    const text = [
      `Hello Afro Heritage Consultancies, this is ${f.name.trim()}.`,
      f.subject && `Subject: ${f.subject}`,
      "",
      f.message.trim(),
      "",
      f.phone && `Phone: ${f.phone}`,
      f.email && `Email: ${f.email}`,
    ].filter((x) => x !== false && x !== undefined).join("\n").trim();
    const link = whatsappLink(text);
    setSending(true);
    setFailed(null);
    try {
      await submitMessage(f);
      setDone({ wa: link });
      toast({ tone: "success", title: "Message sent", desc: "AHC has your message." });
    } catch (err) {
      setFailed({ error: err.message, link });
    } finally {
      setSending(false);
    }
  };

  if (done)
    return (
      <div ref={focusOnMount} tabIndex={-1} className="tw:rounded-3xl tw:border tw:border-emerald-500/30 tw:bg-emerald-500/10 tw:p-8 tw:text-center">
        <IcCircleCheck className="tw:mx-auto tw:h-12 tw:w-12 tw:text-emerald-600" />
        <h3 className="tw:mt-4 tw:text-2xl tw:font-semibold">Message sent</h3>
        <p className="tw:mt-2 tw:text-ink/70">Thanks {f.name.trim().split(" ")[0]}! Your message has reached AHC. We usually reply within a few hours.</p>
        <div className="tw:mt-6 tw:flex tw:flex-wrap tw:justify-center tw:gap-3">
          <a href={done.wa} target="_blank" rel="noreferrer" className={btn("whatsapp")}><IcWhatsapp /> Also message us on WhatsApp</a>
        </div>
        <p className="tw:mt-3 tw:text-sm tw:text-ink/70">Urgent? Call us on <a href={SITE.phoneHref} className="tw:font-semibold tw:underline">{SITE.phone}</a>.</p>
        <Button variant="ghost" size="sm" className="tw:mt-2" onClick={() => { setDone(false); setF({ name: "", phone: "", email: "", subject: "", message: "", website: "" }); }}>Write another message</Button>
      </div>
    );

  return (
    <form noValidate onSubmit={submit} className="tw:space-y-4" aria-label="Contact">
      <Field label="Your name" htmlFor="ct-name" required error={errors.name}>
        <input id="ct-name" autoComplete="name" value={f.name} onChange={set("name")} className={inputClass} />
      </Field>
      <div className="tw:grid tw:gap-4 tw:sm:grid-cols-2">
        <Field label="Phone / WhatsApp" htmlFor="ct-phone" error={errors.phone}>
          <input id="ct-phone" type="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} placeholder="0712 345 678" className={inputClass} />
        </Field>
        <Field label="Email (optional)" htmlFor="ct-email">
          <input id="ct-email" type="email" autoComplete="email" value={f.email} onChange={set("email")} placeholder="you@example.com" className={inputClass} />
        </Field>
      </div>
      <Field label="Subject" htmlFor="ct-subject">
        <select id="ct-subject" value={f.subject} onChange={set("subject")} className={inputClass}>
          <option value="">General question</option>
          <option>Tuition</option>
          <option>Language classes</option>
          <option>Digital skills training</option>
          <option>Photo walks & community groups</option>
          <option>Tech Hub services</option>
          <option>Partnerships</option>
        </select>
      </Field>
      <Field label="Message" htmlFor="ct-message" required error={errors.message}>
        <textarea id="ct-message" rows={5} value={f.message} onChange={set("message")} className={inputClass} />
      </Field>
      <SpamTrap value={f.website} onChange={set("website")} />
      {failed && <SendFailed {...failed} />}
      <Button type="submit" size="lg" disabled={sending}>{sending ? "Sending…" : "Send message"}</Button>
    </form>
  );
}
