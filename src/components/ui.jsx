import { Children, cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Tooltip } from "bootstrap";
import { IcCircleAlert, IcCircleCheck, IcInfo, IcLoaderCircle, IcMoon, IcSun, IcX } from "./icons";

export const cx = (...c) => c.filter(Boolean).join(" ");

const SITE_TITLE = "Afro Heritage Consultancies";
/** Sets the browser-tab title for the current page: "Programs | Afro Heritage Consultancies". */
export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_TITLE}` : `${SITE_TITLE} — Touching Minds, Educating Hearts`;
  }, [title]);
}

/** Moves focus to the first field marked invalid, so its error (aria-describedby) is read out. */
export function focusFirstInvalid(form) {
  requestAnimationFrame(() => form?.querySelector('[aria-invalid="true"]')?.focus());
}

export function Container({ className = "", children }) {
  return <div className={cx("tw:mx-auto tw:w-full tw:max-w-6xl tw:px-4 tw:sm:px-6", className)}>{children}</div>;
}

/** Small caps label above a heading. Pass `color` (a text colour class) to change it on dark or coloured backgrounds. */
export function Eyebrow({ children, className = "", color = "tw:text-rust" }) {
  return <p className={cx("tw:text-xs tw:font-semibold tw:uppercase tw:tracking-[0.2em]", color, className)}>{children}</p>;
}

/** Section heading block. Pass as="h1" when it is the page's main heading. */
export function SectionTitle({ eyebrow, title, subtitle, center = false, as: Heading = "h2" }) {
  return (
    <div data-reveal className={cx("tw:mb-10", center && "tw:mx-auto tw:max-w-2xl tw:text-center")}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <Heading className="tw:mt-3 tw:text-3xl tw:font-semibold tw:leading-tight tw:sm:text-4xl">{title}</Heading>
      {subtitle && <p className="tw:mt-3 tw:text-base tw:leading-relaxed tw:text-ink/70">{subtitle}</p>}
    </div>
  );
}

const variants = {
  primary: "tw:bg-rust-fill tw:text-white tw:hover:bg-rust-fill-hover",
  dark: "tw:bg-ink tw:text-cream tw:hover:bg-ink/85",
  sage: "tw:bg-sage-300 tw:text-ink tw:hover:bg-sage-400",
  outline: "tw:border-2 tw:border-ink/15 tw:text-ink tw:hover:border-rust tw:hover:text-rust",
  whatsapp: "tw:bg-whatsapp tw:text-night tw:hover:brightness-95", // dark text: white on WhatsApp green is only 2:1
  ghost: "tw:text-ink/70 tw:hover:bg-ink/5 tw:hover:text-ink",
  danger: "tw:bg-red-600 tw:text-white tw:hover:bg-red-700",
};
const sizes = { sm: "tw:px-3 tw:py-1.5 tw:text-sm", md: "tw:px-5 tw:py-2.5 tw:text-sm", lg: "tw:px-7 tw:py-3.5 tw:text-base" };
export const btn = (variant = "primary", size = "md", extra = "") =>
  cx("shine tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-full tw:font-semibold tw:transition tw:duration-300 tw:motion-safe:hover:-translate-y-0.5 tw:hover:shadow-lg tw:active:translate-y-0 tw:disabled:cursor-not-allowed tw:disabled:opacity-50 tw:disabled:hover:translate-y-0", variants[variant], sizes[size], extra);

export function Button({ variant, size, className, ...props }) {
  return <button type="button" {...props} className={btn(variant, size, className)} />;
}

export function ButtonLink({ to, variant, size, className, children, ...rest }) {
  if (/^(https?:|tel:|mailto:)/.test(to))
    return <a href={to} target={to.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={btn(variant, size, className)} {...rest}>{children}</a>;
  return <Link to={to} className={btn(variant, size, className)} {...rest}>{children}</Link>;
}

export function Badge({ children, className = "" }) {
  return <span className={cx("tw:inline-flex tw:items-center tw:gap-1 tw:rounded-full tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-semibold", className)}>{children}</span>;
}

export function Loading({ label = "Loading…" }) {
  return (
    <div className="tw:flex tw:items-center tw:justify-center tw:gap-2 tw:py-16 tw:text-ink/70">
      <IcLoaderCircle className="spin tw:h-5 tw:w-5" /> {label}
    </div>
  );
}

export function ErrorState({ onRetry }) {
  return (
    <div className="tw:rounded-3xl tw:border tw:border-red-200 tw:bg-red-50 tw:p-8 tw:text-center" role="alert">
      <IcCircleAlert className="tw:mx-auto tw:h-8 tw:w-8 tw:text-red-600" />
      <p className="tw:mt-3 tw:font-semibold">We couldn't load this right now.</p>
      <p className="tw:mt-1 tw:text-sm tw:text-ink/70">Check your connection, or reach us on WhatsApp while we sort it out.</p>
      {onRetry && <Button variant="outline" size="sm" className="tw:mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export const inputClass =
  "tw:w-full tw:rounded-xl tw:border tw:border-ink/15 tw:bg-surface tw:px-4 tw:py-3 tw:text-sm tw:text-ink tw:placeholder:text-ink/65 tw:transition tw:focus:border-rust tw:aria-[invalid=true]:border-red-500";

/**
 * Label + one form control + its hint or error. The control (the single child) is
 * wired up here: aria-describedby points at the hint/error, aria-invalid follows
 * the error and required is set, so each form doesn't repeat it.
 * Set `live` when the error must be announced while focus stays in the field.
 */
export function Field({ label, htmlFor, required, error, hint, live = false, children }) {
  const descId = `${htmlFor}-desc`;
  const desc = error || hint;
  const child = Children.only(children);
  const control = isValidElement(child)
    ? cloneElement(child, {
        "aria-describedby": cx(child.props["aria-describedby"], desc && descId) || undefined,
        "aria-invalid": child.props["aria-invalid"] ?? (error ? true : undefined),
        required: child.props.required ?? (required || undefined),
      })
    : child;
  return (
    <div className="tw:space-y-1.5">
      <label htmlFor={htmlFor} className="tw:block tw:text-sm tw:font-medium">
        {label} {required && <span className="tw:text-rust" aria-hidden="true">*</span>}
      </label>
      {control}
      {error ? (
        <p id={descId} className="tw:text-xs tw:text-red-700 tw:dark:text-red-400" role={live ? "alert" : undefined}>{error}</p>
      ) : hint ? (
        <p id={descId} className="tw:text-xs tw:text-ink/70">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * Modal dialog on the native <dialog> element: showModal() makes the rest of the page
 * inert, keeps focus inside, closes on Esc and returns focus to the opener on close.
 * The parent owns `open`; Esc and backdrop clicks call onClose.
 */
export function Modal({ open, onClose, title, children, wide = false }) {
  if (!open) return null;
  return <ModalDialog onClose={onClose} title={title} wide={wide}>{children}</ModalDialog>;
}

function ModalDialog({ onClose, title, children, wide }) {
  const ref = useRef(null);
  const titleId = useId();
  const requestClose = useEffectEvent(() => onClose());
  useLayoutEffect(() => {
    const d = ref.current;
    const opener = document.activeElement;
    d.showModal();
    // Esc: let React state close it (the parent unmounts the dialog).
    const onCancel = (e) => {
      e.preventDefault();
      requestClose();
    };
    // Click on the backdrop. It also targets the <dialog>, like a click on the box's
    // padding, so check that the pointer was outside the box.
    const onClick = (e) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) requestClose();
    };
    d.addEventListener("cancel", onCancel);
    d.addEventListener("click", onClick);
    return () => {
      d.removeEventListener("cancel", onCancel);
      d.removeEventListener("click", onClick);
      if (d.open) d.close();
      opener?.focus?.();
    };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={title ? titleId : undefined}
      className={cx(
        "tw:m-0 tw:mt-auto tw:max-h-[92dvh] tw:w-full tw:max-w-full tw:overflow-y-auto tw:rounded-t-3xl tw:bg-cream tw:p-6 tw:text-ink tw:shadow-2xl tw:backdrop:bg-ink/60 tw:backdrop:backdrop-blur-sm tw:sm:m-auto tw:sm:rounded-3xl tw:sm:p-8",
        wide ? "tw:sm:max-w-2xl" : "tw:sm:max-w-md",
      )}>
      <button type="button" onClick={onClose} aria-label="Close" className="tw:absolute tw:right-4 tw:top-4 tw:rounded-full tw:p-1.5 tw:text-ink/70 tw:hover:bg-ink/5 tw:hover:text-ink"><IcX className="tw:h-5 tw:w-5" /></button>
      {title && <h2 id={titleId} className="tw:mb-5 tw:pr-8 tw:text-2xl tw:font-semibold">{title}</h2>}
      {children}
    </dialog>
  );
}

/* ---------- Toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((t) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((ts) => [...ts, { ...t, id }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4500);
  }, []);
  const icons = { success: IcCircleCheck, error: IcCircleAlert, info: IcInfo };
  const tones = { success: "tw:text-emerald-600", error: "tw:text-red-600", info: "tw:text-rust" };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="tw:pointer-events-none tw:fixed tw:bottom-4 tw:left-1/2 tw:z-[90] tw:flex tw:w-[min(380px,calc(100vw-2rem))] tw:-translate-x-1/2 tw:flex-col tw:gap-2 tw:sm:left-auto tw:sm:right-4 tw:sm:translate-x-0" aria-live="polite">
        {toasts.map((t) => {
          const I = icons[t.tone || "info"];
          return (
            <div key={t.id} className="tw:pointer-events-auto tw:flex tw:gap-3 tw:rounded-2xl tw:border tw:border-ink/10 tw:bg-surface tw:p-4 tw:shadow-xl">
              <I className={cx("tw:mt-0.5 tw:h-5 tw:w-5 tw:shrink-0", tones[t.tone || "info"])} />
              <div className="tw:min-w-0 tw:flex-1">
                <p className="tw:text-sm tw:font-semibold">{t.title}</p>
                {t.desc && <p className="tw:mt-0.5 tw:text-sm tw:text-ink/70">{t.desc}</p>}
              </div>
              <button type="button" aria-label={`Dismiss: ${t.title}`} onClick={() => setToasts((ts) => ts.filter((x) => x.id !== t.id))} className="tw:-m-1 tw:self-start tw:rounded-full tw:p-1.5 tw:text-ink/70 tw:hover:bg-ink/5 tw:hover:text-ink"><IcX /></button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Bootstrap tooltip hook ---------- */
export function useTooltip(title, placement = "top") {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !title) return;
    const tip = Tooltip.getOrCreateInstance(el, { title, placement, trigger: "hover focus" });
    tip.setContent({ ".tooltip-inner": title });
    return () => tip.dispose();
  }, [title, placement]);
  return ref;
}

/* ---------- Theme ----------
 * The site follows the system light/dark setting. The toggle shows the opposite
 * of what is on screen; the choice is stored only while it differs from the
 * system, so choosing the system's scheme again goes back to following it.
 * The inline script in index.html applies the same rules before first paint.
 */
const SCHEME_KEY = "color-scheme";
const systemScheme = () => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

function readOverride() {
  try {
    const v = localStorage.getItem(SCHEME_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

/** Applies an override ("light" | "dark") or null (follow the system); returns the scheme shown. */
function applyScheme(override) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = override ?? "light dark";
  const shown = override ?? systemScheme();
  document.documentElement.setAttribute("data-theme", shown);
  document.documentElement.setAttribute("data-bs-theme", shown);
  return shown;
}

export function ThemeToggle({ className = "" }) {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute("data-theme") || systemScheme());
  useEffect(() => {
    // Follow system changes while there is no override, and changes made in other tabs.
    const sync = () => setTheme(applyScheme(readOverride()));
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onStorage = (e) => (e.key === SCHEME_KEY || e.key === null) && sync();
    mq.addEventListener("change", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const next = theme === "dark" ? "light" : "dark";
  const toggle = () => {
    const override = next === systemScheme() ? null : next;
    try {
      if (override) localStorage.setItem(SCHEME_KEY, override);
      else localStorage.removeItem(SCHEME_KEY);
    } catch {
      /* storage blocked: the theme still changes for this visit */
    }
    setTheme(applyScheme(override));
  };
  const label = `Switch to ${next} theme`;
  const ref = useTooltip(label, "bottom");
  return (
    <button
      ref={ref}
      type="button"
      onClick={toggle}
      aria-label={label}
      className={cx("tw:relative tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:overflow-hidden tw:rounded-full tw:bg-sage-200 tw:text-ink tw:transition tw:motion-safe:hover:rotate-12 tw:hover:bg-sage-300", className)}
    >
      <IcSun className={cx("tw:absolute tw:text-lg tw:transition tw:duration-500", theme === "dark" ? "tw:motion-safe:translate-y-8 tw:opacity-0" : "tw:translate-y-0 tw:opacity-100")} />
      <IcMoon className={cx("tw:absolute tw:text-lg tw:transition tw:duration-500", theme === "dark" ? "tw:translate-y-0 tw:opacity-100" : "tw:motion-safe:-translate-y-8 tw:opacity-0")} />
    </button>
  );
}

/** Logo that swaps to the light-lettered version in dark mode. */
export function Logo({ className = "tw:h-12 tw:w-auto tw:sm:h-14" }) {
  return (
    <>
      <img src="/images/logo.png" alt="Afro Heritage Consultancies" width="160" height="72" className={cx(className, "tw:dark:hidden")} />
      <img src="/images/logo-light.png" alt="Afro Heritage Consultancies" width="160" height="72" className={cx(className, "tw:hidden tw:dark:block")} />
    </>
  );
}
