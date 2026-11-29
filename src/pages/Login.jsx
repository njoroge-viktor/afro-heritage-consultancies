import { useId, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { IcEye, IcEyeOff } from "../components/icons";
import { Button, Container, Field, Loading, btn, focusFirstInvalid, inputClass, useTitle, useToast } from "../components/ui";
import { safeNext, useAuth } from "../lib/auth";
import { whatsappLink } from "../lib/site";

/** Password input with a Show password toggle (aria-pressed; the label stays the same). */
function PasswordInput({ id, autoComplete, describedBy, invalid, value, onChange, minLength }) {
  const [shown, setShown] = useState(false);
  const warn = useId();
  return (
    <div className="tw:relative">
      <input id={id} name={id} type={shown ? "text" : "password"} autoComplete={autoComplete} required minLength={minLength} maxLength={200}
        value={value} onChange={onChange} aria-describedby={describedBy || undefined} aria-invalid={invalid || undefined}
        autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done" className={`${inputClass} tw:pr-12`} />
      <button type="button" aria-pressed={shown} aria-label="Show password" aria-describedby={warn} onClick={() => setShown((s) => !s)}
        className="tw:absolute tw:inset-y-0 tw:right-1 tw:my-auto tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-lg tw:text-ink/70 tw:hover:bg-ink/5 tw:hover:text-ink">
        {shown ? <IcEyeOff /> : <IcEye />}
      </button>
      <span id={warn} className="tw:sr-only">Shows your password on screen.</span>
    </div>
  );
}

function SignInForm({ onDone }) {
  const { signIn } = useAuth();
  const [f, setF] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) return form.reportValidity();
    setBusy(true);
    setError("");
    try {
      await signIn(f.email, f.password);
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate aria-labelledby="signin-title" className="tw:space-y-4">
      <h1 id="signin-title" className="tw:text-3xl tw:font-semibold">Sign in</h1>
      {error && <p role="alert" className="tw:rounded-xl tw:bg-red-50 tw:px-4 tw:py-3 tw:text-sm tw:text-red-800 tw:dark:bg-red-950 tw:dark:text-red-200">{error}</p>}
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="username" spellCheck={false} enterKeyHint="next" maxLength={254}
          value={f.email} onChange={(e) => setF((s) => ({ ...s, email: e.target.value }))} required className={inputClass} />
      </Field>
      <div className="tw:space-y-1.5">
        <label htmlFor="current-password" className="tw:block tw:text-sm tw:font-medium">Password</label>
        <PasswordInput id="current-password" autoComplete="current-password" value={f.password} onChange={(e) => setF((s) => ({ ...s, password: e.target.value }))} />
      </div>
      <Button type="submit" size="lg" className="tw:w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      <p className="tw:text-sm tw:text-ink/70">
        Forgot your password? <a href={whatsappLink("Hello AHC, I need help resetting my website password.")} target="_blank" rel="noreferrer" className="tw:font-semibold tw:underline">Ask us on WhatsApp</a> and we'll reset it.
      </p>
    </form>
  );
}

function SignUpForm({ onDone }) {
  const { signUp } = useAuth();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) er.email = "Enter a valid email address, like name@example.com.";
    if (f.password.length < 10) er.password = "Use at least 10 characters. A short sentence works well.";
    setErrors(er);
    if (Object.keys(er).length) return focusFirstInvalid(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await signUp(f.name.trim(), f.email.trim(), f.password);
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate aria-labelledby="signup-title" className="tw:space-y-4">
      <h2 id="signup-title" className="tw:text-3xl tw:font-semibold">Become a member</h2>
      <p className="tw:text-sm tw:text-ink/70">Members can sign in from any device to follow AHC news and events. It's free.</p>
      {error && <p role="alert" className="tw:rounded-xl tw:bg-red-50 tw:px-4 tw:py-3 tw:text-sm tw:text-red-800 tw:dark:bg-red-950 tw:dark:text-red-200">{error}</p>}
      <Field label="Full name" htmlFor="full-name" required error={errors.name}>
        <input id="full-name" name="full-name" autoComplete="name" enterKeyHint="next" maxLength={80} value={f.name} onChange={set("name")} className={inputClass} />
      </Field>
      <Field label="Email" htmlFor="new-email" required error={errors.email}>
        <input id="new-email" name="email" type="email" autoComplete="username" spellCheck={false} enterKeyHint="next" maxLength={254} value={f.email} onChange={set("email")} className={inputClass} />
      </Field>
      <div className="tw:space-y-1.5">
        <label htmlFor="new-password" className="tw:block tw:text-sm tw:font-medium">Password <span className="tw:text-rust" aria-hidden="true">*</span></label>
        <PasswordInput id="new-password" autoComplete="new-password" minLength={10} value={f.password} onChange={set("password")} describedBy="new-password-desc" invalid={!!errors.password} />
        <p id="new-password-desc" className={errors.password ? "tw:text-xs tw:text-red-700 tw:dark:text-red-400" : "tw:text-xs tw:text-ink/70"}>{errors.password ?? "At least 10 characters. Your browser can suggest a strong one."}</p>
      </div>
      <Button type="submit" size="lg" variant="dark" className="tw:w-full" disabled={busy}>{busy ? "Creating your account…" : "Create account"}</Button>
    </form>
  );
}

export default function Login() {
  useTitle("Sign in");
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  if (loading) return <Loading />;
  const home = (u) => safeNext(params.get("next"), u?.role === "admin" ? "/admin" : "/account");
  if (user) return <Navigate to={home(user)} replace />;
  const done = (message) => () => {
    toast({ tone: "success", title: message });
    navigate(home(null), { replace: true });
  };
  return (
    <Container className="tw:grid tw:gap-8 tw:py-14 tw:lg:grid-cols-2 tw:lg:gap-12">
      <section className="tw:rounded-3xl tw:bg-surface tw:p-6 tw:shadow-xl tw:ring-1 tw:ring-ink/10 tw:sm:p-10">
        <SignInForm onDone={done("Signed in")} />
      </section>
      <section className="tw:rounded-3xl tw:bg-sage-100 tw:p-6 tw:sm:p-10">
        <SignUpForm onDone={done("Welcome to AHC! Your account is ready.")} />
        <p className="tw:mt-6 tw:text-xs tw:text-ink/70">By creating an account you agree to our <Link to="/about#privacy" className="tw:underline">privacy note</Link>. We only use your email to sign you in and contact you about AHC.</p>
      </section>
    </Container>
  );
}

/** For pages that need a signed-in user (or the admin): shows a sign-in prompt otherwise. */
export function RequireUser({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  if (role && user.role !== role)
    return (
      <Container className="tw:py-24 tw:text-center">
        <h1 className="tw:text-3xl tw:font-semibold">This page is for the AHC admin</h1>
        <p className="tw:mt-3 tw:text-ink/70">You're signed in as {user.email}, a member account.</p>
        <Link to="/account" className={btn("primary", "md", "tw:mt-6")}>Go to your account</Link>
      </Container>
    );
  return children;
}

