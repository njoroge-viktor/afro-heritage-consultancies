import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IcArrowRight, IcCalendarDays, IcLaptop, IcNewspaper } from "../components/icons";
import { Button, Container, Field, btn, inputClass, useTitle, useToast } from "../components/ui";
import { useAuth } from "../lib/auth";
import { postDate } from "../lib/blog";
import { RequireUser } from "./Login";

function AccountPage() {
  const { user, signOut, rename } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState(user.name);
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await rename(name.trim());
      toast({ tone: "success", title: "Name saved" });
    } catch (err) {
      toast({ tone: "error", title: "Couldn't save your name", desc: err.message });
    } finally {
      setBusy(false);
    }
  };
  const links = [
    [IcNewspaper, "Read the blog", "/blog"],
    [IcCalendarDays, "Upcoming events", "/events"],
    [IcLaptop, "Explore the Tech Hub", "/tech-hub"],
  ];
  return (
    <Container className="tw:py-14">
      <p className="tw:text-sm tw:font-semibold tw:text-rust">{user.role === "admin" ? "Admin account" : "AHC member"}</p>
      <h1 className="tw:mt-2 tw:text-4xl tw:font-semibold">Hello, {user.name.split(" ")[0]}</h1>
      <p className="tw:mt-2 tw:text-ink/70">Member since {postDate(user.createdAt)}</p>

      <div className="tw:mt-10 tw:grid tw:gap-8 tw:lg:grid-cols-[1fr_1.2fr]">
        <section aria-labelledby="profile-title" className="tw:rounded-3xl tw:bg-surface tw:p-6 tw:ring-1 tw:ring-ink/10 tw:sm:p-8">
          <h2 id="profile-title" className="tw:text-2xl tw:font-semibold">Your details</h2>
          <form onSubmit={save} className="tw:mt-5 tw:space-y-4">
            <Field label="Name" htmlFor="acct-name" required>
              <input id="acct-name" name="name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </Field>
            <p className="tw:text-sm"><span className="tw:text-ink/70">Email:</span> {user.email}</p>
            <div className="tw:flex tw:flex-wrap tw:gap-3">
              <Button type="submit" disabled={busy || !name.trim() || name.trim() === user.name}>Save name</Button>
              <Button variant="outline" onClick={async () => {
                // Leave this signed-in page first, or the sign-in guard would redirect to /login.
                navigate("/");
                await signOut();
                toast({ tone: "info", title: "Signed out" });
              }}>Sign out</Button>
            </div>
          </form>
          {user.role === "admin" && <Link to="/admin" className={btn("dark", "md", "tw:mt-6")}>Open the admin dashboard <IcArrowRight className="nudge" /></Link>}
        </section>
        <section aria-labelledby="member-links" className="tw:rounded-3xl tw:bg-sage-100 tw:p-6 tw:sm:p-8">
          <h2 id="member-links" className="tw:text-2xl tw:font-semibold">What's new at AHC</h2>
          <ul className="tw:mt-5 tw:grid tw:gap-3">
            {links.map(([I, label, to]) => (
              <li key={to}>
                <Link to={to} className="tw:flex tw:items-center tw:gap-4 tw:rounded-2xl tw:bg-surface tw:p-4 tw:font-semibold tw:ring-1 tw:ring-ink/10 tw:hover:ring-rust">
                  <I className="tw:h-6 tw:w-6 tw:text-rust" /> {label} <IcArrowRight className="nudge tw:ml-auto" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Container>
  );
}

export default function Account() {
  useTitle("Your account");
  return <RequireUser><AccountPage /></RequireUser>;
}
