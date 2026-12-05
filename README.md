# Afro Heritage Consultancies (AHC) website

**Educating Hearts. Enriching Humanity.** The website for Afro Heritage Consultancies, a Kenyan community education organization. Visitors browse programs and events, see schedules and seats left, and send an enrollment request in under two minutes. The pages are static; programs, events, requests, messages, accounts and blog posts are kept on the server (Netlify Functions + Netlify Blobs).

- **Frontend:** React (JSX) + Vite + React Router
- **Styling:** Tailwind CSS v4 (prefixed `tw:`) + Bootstrap 5.3 components
- **Icons:** inline SVG, generated from Bootstrap Icons + Font Awesome
- **Data:** Netlify Functions in `netlify/functions/`, stored in Netlify Blobs. `public/db.json` is only the first-run seed.

## Styling: Tailwind + Bootstrap together

- **Tailwind classes all start with `tw:`** (`tw:flex`, `tw:hover:bg-rust`, `tw:md:grid-cols-3`), so they never collide with Bootstrap class names. Write new Tailwind classes the same way.
- **Bootstrap** is loaded from SCSS (`src/styles/bootstrap.scss`) with only the parts the site uses: root variables, accordion, carousel, offcanvas, tooltip, close button, helpers and utilities. Bootstrap's Reboot is left out on purpose. It is placed in a CSS cascade layer, `@layer theme, base, bootstrap, components, utilities`, so Tailwind utilities override Bootstrap and Bootstrap components keep their own padding. Bootstrap JS (`bootstrap` + Popper) powers the mobile offcanvas menu, the "Life at AHC" carousel, the FAQ accordion and tooltips.
- **Icons:** `src/components/icons.jsx` holds inline SVG icons (`IcClock`, `IcWhatsapp`, …), so no icon fonts are downloaded. It is generated: to add or change an icon, edit the list in `scripts/build-icons.mjs` and run `npm run icons`. Icons are 1em tall, take the text colour and are hidden from screen readers, so give their button or link its own name.
- **Dark / light mode:** the site follows the device setting. The navbar toggle switches to the opposite scheme; the choice is saved in `localStorage` (`color-scheme`) only while it differs from the device, so switching back follows the device again. The inline script in `index.html` applies it before the first paint (`data-theme`, `data-bs-theme` on `<html>` and `<meta name="color-scheme">`). Colours are CSS variables in `src/index.css` (`--ahc-*`), so most components switch automatically. Use `tw:dark:` for one-off dark styles. `night`, `paper` and `leaf` are fixed colours for areas that stay dark in both themes (footer, coworking panel). Use `rust` for rust text and borders, and `rust-fill` for solid rust backgrounds behind white text (it stays dark enough in both themes).
- **Motion:** add `data-reveal` (or `data-reveal="left" | "right" | "zoom"`) to any element to slide it in on scroll. Hover helpers in `index.css`: `lift`, `nudge` (sliding arrow), `icon-pop`, `zoom`, `link-slide`, `slide-right`, `shine`. Movement only runs when the visitor hasn't turned on reduced motion: wrap new movement in `@media (prefers-reduced-motion: no-preference)` in CSS, or use `tw:motion-safe:` in classes. Anything that moves by itself for more than 5 seconds needs a pause button (see the hero, the "Life at AHC" carousel and the program ticker).
- **Fonts:** Fraunces (headings) and Poppins (text) are served from the site itself through the `@fontsource` packages imported in `src/main.jsx`, not from Google Fonts. The build preloads the two the first screen needs (`vite.config.js`).
- **Photos:** each photo in `public/images/site/` also has resized WebP copies (`-480w`, `-800w`, `-1200w`) so phones download small files; `<Photo>` lists them in `srcset`. After adding or replacing a photo, run `npm run images`. Give `<Photo>` a `sizes` value whenever it is shown narrower than the page. The originals are never changed.
- **Link previews:** `og:image` in `index.html` becomes a full address at build time from Netlify's `URL` variable.
- **Security headers:** set in `netlify.toml`. The Content-Security-Policy is written to `dist/_headers` by `vite.config.js` on every build, with hashes of the inline scripts in `index.html`, so those scripts can be edited without breaking it.

## Run it

```bash
npm install
cp .env.example .env   # then fill in AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run dev        # http://localhost:5173 — also runs the Netlify Functions and Blobs locally
npm run build      # static site in dist/ (Netlify builds the functions itself)
npm run preview    # serve the production build locally (no functions)
```

## Accounts, blog and the Tech Hub

> **Reminder: the sign-in is a stand-in.** Members, the admin account and blog posts are
> stored in **Netlify Blobs** and the sign-in is our own email + password code
> (`netlify/lib/server.mts`), **not** Netlify Identity. It's deliberately easy to replace
> later (Netlify DB, Supabase, passkeys or a hosted sign-in provider) when AHC decides.
> It has no email verification or self-service password reset yet: the Log in page tells
> people to ask on WhatsApp, and the admin can remove an account under Admin → Members.

- **Set these in Netlify** (Site configuration → Environment variables, scope must include
  *Functions*), then redeploy:
  - `AUTH_SECRET`: 32+ random characters (e.g. `openssl rand -base64 48`). Without it, sign-in
    shows "isn't set up yet" and everyone browses signed out.
  - `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10+ characters): the first sign-in with these creates
    the admin account. After that the stored password is used, so changing `ADMIN_PASSWORD`
    later has no effect.
- **API** (`netlify/functions/`): `/api/auth/signup|login|logout` (rate-limited), `/api/me`,
  `/api/members` (admin), `/api/posts`, `/api/blog-images`. Sessions are HttpOnly
  `__Host-` cookies; changes must come from the site itself (Fetch Metadata / Origin check).
  Passwords are hashed with scrypt.
- **Data stores**: Blobs stores are shared by every deploy, so deploy previews, branch deploys
  and `npm run dev` use their own copies (`users-deploy-preview`, `posts-dev`, …) and never
  touch the live data. Browse the live data in Netlify under *Data & Storage → Blobs*.
- **Blog** (`/blog`, `/blog/:slug`): the admin writes posts under Admin → Blog posts, with a
  cover photo and photos in the story. Photos are shrunk to WebP in the browser before upload.
  Posts use a little Markdown and are rendered as React elements (no HTML injection).
- **Tech Hub** (`/tech-hub`, `/tech-hub/:service`): its own editorial layout (`TechHub.jsx`,
  `.th-*` styles in `index.css`). Services are listed in `src/lib/techhub.js`.
- **Gallery** (`/gallery`): every photo in the manifest, by section (`GALLERY_SECTIONS` in
  `src/lib/media.js`), with a full-size viewer.
- **Our team** (About → `#team`): `src/lib/team.js`. Entries without a name show as
  placeholders: fill in names, bios and photos there.
- Programs, events, enrollment requests and messages are on the server too (see "How data works").
- `npm audit` lists moderate issues in the Netlify local-dev tools only;
  `npm audit --omit=dev` (what ships) is clean.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Home: program areas, featured programs, upcoming events, coworking space |
| `/programs` | Catalogue filtered by Education / Digital / Community, with search |
| `/programs/:slug` | Audience, schedule, duration, seats left + enrollment form (Language has English / Kiswahili / French tabs) |
| `/events` | Events and intakes (menu: Media › Events; `/media` redirects here) |
| `/gallery` | Photo gallery (menu: Media › Gallery) |
| `/resources` | Free revision papers by subject and level (`/past-papers` redirects here) |
| `/enroll` | Enrollment request (`?program=<slug>` or `?event=<id>` preselects) |
| `/contact` | Contact form, WhatsApp, phone, map |
| `/about` | About AHC + privacy note |
| `/blog`, `/blog/:slug` | The AHC Journal (blog) |
| `/tech-hub`, `/tech-hub/:service` | Tech Hub front page and service pages |
| `/login`, `/account` | Sign in / become a member; member account |
| `/admin` | Staff dashboard (admin sign-in) |

## How data works

Programs, events, enrollment requests and messages are kept in Netlify Blobs (`netlify/lib/data.mts`, one record per blob). The first time the data is used on a site, it is filled from **`public/db.json`**. After that the server is the only copy: editing `db.json` and redeploying no longer changes the live programs. Edit them in Admin instead.

| Action | Where it goes |
| --- | --- |
| A visitor sends an **enrollment request** or **contact message** | `POST /api/submit/enrollment` or `/api/submit/message` (`netlify/functions/submit.mts`). It is saved for the admin; the visitor can then also send it on WhatsApp (+254 117 455 148). No sign-in needed; rate-limited, with a hidden spam-trap field. |
| Staff **log a request** that arrived by WhatsApp/phone, change its status, add notes | Saved on the server (admin only) |
| Staff **add or edit programs/events** | Saved on the server and shown on the site straight away |

`netlify/functions/data.mts` serves `/api/programs`, `/api/events` (public; programs include an `enrolled` count for "seats left") and `/api/enrollments`, `/api/messages` (admin only). Changes need the admin's session and come from the site itself. `src/lib/api.js` still answers json-server-style queries (`?active=true`, `_sort`, `_order`, `_limit`, `field_gte`) on what the server returns.

Deploy previews and branch deploys get their own stores, so test requests there never mix with the live data.

**The fees, schedules and seat numbers in `db.json` are placeholders.** Replace them with AHC's real details. The coworking space details and the "Raise Smart, Raise Safe" workshop come from AHC's flyers.

## Photos and video

The client's photos and testimonial video are in `public/images/site/`, with `images-manifest.json` (size, placement and alt text for each file) as the source of truth. `src/lib/media.js` reads the manifest; `src/components/media.jsx` has `<Photo name="…">` (WebP with JPEG fallback, width/height and alt from the manifest, lazy unless `priority`) and `<TestimonialVideo>`.

- The photos are already sized, colour-corrected and **watermarked in the bottom-right corner**. Don't re-crop, re-colour or re-compress them, and keep overlays and text out of the bottom-right ~20%. When a photo is shown in a different shape, use the `KEEP_WATERMARK` positions in `media.js` so the corner stays in frame.
- Photos listed in `UNCONFIRMED` (in `media.js`) show only on the dev server, with an "Awaiting client confirmation" badge. Add new photos there until the client confirms consent and captions.
- Still needed from the client (search for `TODO(client)`): the Software Engineer's name and team photos (`src/lib/team.js`), and impact figures for the book-donation section (`IMPACT`). Names for the partner, volunteer and graduate are only needed if captions are added.

## Past papers

The documents are in `public/papers/<subject>/<form>/` and the catalogue is `public/papers.json` (it is separate from the programs and events data). To add one:

1. Put the file in the right folder, with a lowercase-and-hyphens name. Keep it small, since learners download on mobile data.
2. Add an entry to `public/papers.json` with a new `id`: `title`, `subject`, `level` (`Form 1` … `Form 4` or `Form 1–4`), `type` (`exam`, `questions`, `answers` or `notes`), `credit` (author or school, or `""`), `file`, `format`, `bytes` and `pages` (PDF page count, otherwise `null`). New subjects appear in the filter automatically.

Don't add published textbooks (KLB, Cambridge/Hodder and similar) or KNEC tables. If an owner asks for a document to be credited differently or removed, update or delete its entry and file.

## Admin

Sign in at `/login` with the admin account (`ADMIN_EMAIL` / `ADMIN_PASSWORD`, see "Accounts, blog and the Tech Hub" above); the footer's "Admin login" link goes there too. Member accounts can't open the dashboard.

The dashboard has:

- **Blog posts:** write, preview, publish, edit and delete posts, with photos. Published posts appear on `/blog` and the Tech Hub for everyone straight away.
- **Members:** everyone who has signed up; remove an account if needed.
- **Stats** that track the MVP success measures: requests in the last 8 weeks against the goal of 30, new requests, requests overdue (more than 24 h without a reply) and average first-response time. They count every request on the server.
- **Enrollment requests:** requests from the website, plus any you log from WhatsApp/phone; filter, search, move each one *new → contacted → enrolled*, add notes, call or WhatsApp in one click, delete, export to CSV. Marking a request *enrolled* reduces that program's seats left on the site.
- **Messages**, and **Programs and Events** (add, edit, hide/show, delete).

> ⚠️ Only the admin can read enrollment requests and messages. `public/db.json` is a public file: never put learner details in it.

## Deploying (Netlify)

Connect the repo in Netlify. `netlify.toml` builds with `npm run build` and publishes `dist/`. `public/_redirects` sends every route to the React app, while static files like `/db.json` are still served directly. Netlify also builds and deploys the functions in `netlify/functions/`. Set `AUTH_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (see "Accounts, blog and the Tech Hub") before relying on sign-in.

When you're ready to receive requests directly instead of over WhatsApp (for example with Netlify Forms, Netlify Functions + Blobs, or a hosted database), only `src/lib/api.js` and the two forms need to change.

## Out of scope (later phases)

M-Pesa payments, learner accounts, online classes/LMS, SMS reminders, blog.
