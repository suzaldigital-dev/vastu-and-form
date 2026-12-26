# Vastu & Form — Architect & Interior Designer Portfolio & Client Connect Portal

An editorial directory and client-connect portal for architecture and interior design studios in India. Homeowners discover studios, read documented case files, compare shortlisted practices and hold one accountable conversation; studios manage enquiries, portfolios, site visits and their public profile; administrators moderate content, manage accounts and read first-party analytics.

Built as a **Unified Mentor internship project** with **React 18 + Vite + Supabase + Vercel**.

---

## Live deliverables

| Deliverable | Link |
| --- | --- |
| **Live portal** | https://vastu-and-form.vercel.app |
| **Source code (GitHub)** | https://github.com/suzaldigital-dev/vastu-and-form |
| **Detailed project report (PDF, 52 pages)** | https://vastu-and-form.vercel.app/deliverables/Vastu-and-Form-Project-Report.pdf |
| **Project explanation video (1080p)** | https://vastu-and-form.vercel.app/deliverables/Vastu-and-Form-Project-Explanation.mp4 |
| **Internship experience & feedback video (1080p)** | https://vastu-and-form.vercel.app/deliverables/Vastu-and-Form-Internship-Feedback.mp4 |

All five links are public, HTTPS and static — the PDF and MP4 files are served directly from the `client/public/deliverables/` folder on the same Vercel deployment.

---

## Screenshots

| Editorial home | Style explorer |
| --- | --- |
| ![Home page](docs/screenshots/home-hero.jpg) | ![Style explorer](docs/screenshots/home-styles.jpg) |

| Studio directory | Public portfolio (case files) |
| --- | --- |
| ![Directory](docs/screenshots/directory.jpg) | ![Portfolio](docs/screenshots/profile-portfolio.jpg) |

| Client desk | Compare saved studios |
| --- | --- |
| ![Client dashboard](docs/screenshots/client-dashboard.jpg) | ![Compare](docs/screenshots/client-compare.jpg) |

| Studio (mediator) desk | Add / edit a case file |
| --- | --- |
| ![Mediator dashboard](docs/screenshots/mediator-dashboard.jpg) | ![Add project](docs/screenshots/mediator-add-project.jpg) |

| Admin moderation desk | First-party analytics |
| --- | --- |
| ![Admin overview](docs/screenshots/admin-overview.jpg) | ![Admin analytics](docs/screenshots/admin-analytics.jpg) |

---

## Overview

### The problem

For homeowners, finding the right architect or interior designer usually means social feeds, word of mouth or brokers. Portfolios are scattered across platforms, credentials are hard to verify, and the same brief is explained again and again. Studios, meanwhile, lose track of valuable enquiries across chat apps.

### The product

Vastu & Form replaces that with one calm, transparent place to:

- **Discover** studios through an editorial home page, a six-language Style Explorer and a URL-driven directory (search, city, style, budget, experience, four sort modes).
- **Evaluate** studios through long-form public profiles with honest credential states, documented case files (gallery, facts, material palette, narrative) and a moderated guest book of reviews.
- **Connect** through a validated two-step project brief, a threaded conversation with status timeline, shortlist-and-compare, and structured site-visit requests.
- **Manage** the whole marketplace from an admin desk with live KPIs, moderation queues, studio controls, user management, reports and an append-only activity log.

### The four roles

| Role | Who | What they can do |
| --- | --- | --- |
| **Visitor** | Not signed in | Browse home, style explorer, directory, published studio profiles, case files and published reviews; subscribe to the newsletter; report content |
| **Client** | Self-registered user | Save and compare studios, send project briefs, converse with studios, request site visits, write reviews, track everything on the client desk |
| **Mediator** | Client upgraded by the admin | Studio desk: reply to enquiries, accept/close briefs, manage portfolio projects, edit the public profile, confirm/complete/decline site visits |
| **Admin** | Single seeded account | Live KPIs, first-party analytics, review/project/studio moderation, studio featured/unlisted controls, report resolution, user lifecycle, activity log |

---

## Feature highlights

### Public experience
- Magazine-style home page with a live cover (latest published case file), featured studio card, live counters, search strip, Style Explorer, editorial standard and three-step process.
- Directory with free-text search, filters for city / budget / experience / style and sort by rating, popularity, experience or accessibility — every control mirrored in the URL so views are shareable.
- Studio profile: masthead, tagline pull quote, credential status (never decorated as "verified" when absent), completeness meter, cover photography, save/share/report actions.
- Asymmetric case-file grid with a full lightbox (gallery, structured facts, materials, narrative, keyboard controls, focus-managed dialog).
- Moderated guest book: one review per client per studio, score histogram built from published reviews only, pending state clearly labelled.
- Site-visit booking dialog: preferred date, morning/afternoon/evening slot, in-person or video-call mode, notes.
- Client-only auth panel with live password-strength meter; no role picker, no invite code, no demo accounts, and **no forgot-password/reset flow** (per project brief; see Security).

### Client desk
- Four counters (open briefs, studios in conversation, accepted briefs, saved studios) and status filters with live counts.
- Master–detail brief workspace: facts, timeline, original brief, threaded conversation, unread highlights and read receipts.
- Saved studios synced to the account, with a side-by-side compare view (city, budget range, experience, styles) and Supabase Realtime updates.

### Studio (mediator) desk
- Enquiry inbox with status filters, accept project with optional note, close inquiry; every transition appended to the client-visible timeline.
- Portfolio manager: add/edit modal with story, materials, gallery, HTTPS cover URL, field-level validation and status badges (published / flagged / hidden).
- Public profile editor for the exact data behind the public page (identity, tagline, bio, budgets, styles, services, credentials, contact, cover).
- Site-visits tab: confirm, complete or decline requests.

### Admin desk
- Five live KPIs, inquiry pipeline bars, directory footprint by city, secondary health stats.
- First-party analytics: 14-day page-visit chart, totals, unique visitors and top routes from `site_visits` — no third-party tracker or cookie banner.
- Moderation loops for reviews, projects and studios; report queue with resolution notes.
- User lifecycle: upgrade client → mediator (creates and links a studio listing), suspend/reactivate, and delete through an admin-checked `SECURITY DEFINER` RPC (`admin_delete_user`) — no service-role key in the browser.
- Searchable activity log, realtime updates across all desks.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React 18, React Router 6, Vite 6, Tailwind CSS 3, Framer Motion, lucide-react |
| State | Single `AppContext` — session, normalised snapshot, role-checked mutations, realtime subscription |
| Backend | Supabase (Auth, PostgREST, Realtime, PostgreSQL) in `ap-south-1` |
| Database | 11 tables, Row Level Security on every table, 2 trigger functions, 1 admin RPC |
| Delivery | Vercel static build + SPA rewrites; Supabase CDN for media |
| Testing | Node built-in test runner (`node --test`) — 24 unit tests in 3 files |
| Typography | Cormorant Garamond (display serif) + Plus Jakarta Sans (UI) |

---

## Architecture

```
┌──────────────────────────── Presentation — React 18 SPA ────────────────────────────┐
│  Public (Home · Directory · Profile · Auth)                                         │
│  Client desk (Briefs · Saved studios · Compare · Reviews)                          │
│  Studio desk (Enquiries · Portfolio · Profile · Site visits)                        │
│  Admin desk  (KPIs · Analytics · Moderation · Users · Activity log)                 │
└───────────────────────────────────┬─────────────────────────────────────────────────┘
                                    │ React Router 6 role guards · shared design system
┌───────────────────────────── Application state — AppContext ─────────────────────────┐
│  Session & profile · Normalised snapshot of 11 tables · Mutations + RBAC            │
│  Realtime refresh on postgres_changes                                               │
└───────────────────────────────────┬─────────────────────────────────────────────────┘
                                    │ supabase-js 2.121 · public anon key only · HTTPS
┌──────────────────────────── Supabase platform (ap-south-1) ──────────────────────────┐
│  Supabase Auth (email + password) · PostgREST + RLS · Realtime (all 11 tables)      │
│  PostgreSQL (tables, constraints, triggers, admin RPC)                              │
└───────────────────────────────────┬─────────────────────────────────────────────────┘
                                    │ Static delivery over HTTPS
┌──────────────────────────────── Edge & external ─────────────────────────────────────┐
│  Vercel CDN (built SPA, SPA rewrites, /deliverables/) · Unsplash CDN · first-party  │
│  telemetry (anonymous page views in site_visits)                                    │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

The same rule is enforced at three layers: the route guard (convenience), the context checks (policy) and PostgreSQL Row Level Security (final arbiter). The browser never holds a privileged key.

---

## Database

Schema source: [`supabase/schema.sql`](supabase/schema.sql) and [`supabase/migrations/20261224_portal_upgrade.sql`](supabase/migrations/20261224_portal_upgrade.sql).

| Table | Purpose |
| --- | --- |
| `users` | Application profile + role for each `auth.users` row; saved studio ids, mediator's `designer_id`, `password_plain` |
| `listings` | Studio / public profile owned one-to-one by a mediator |
| `projects` | Case files owned by a studio, with status `published` / `flagged` / `hidden` |
| `inquiries` | Project briefs with ordered `messages` and `timeline_history` JSONB arrays |
| `reviews` | One review per client per studio; status `pending` / `published` / `hidden` |
| `reports` | Client reports on studios, projects or reviews, resolved by admins |
| `activity_logs` | Append-only audit trail: actor, action, target, timestamp |
| `site_visits` | Anonymous first-party page views (insert public, read admin only) |
| `inquiry_reads` | Per-user read receipts for inquiry threads |
| `consultation_requests` | Site-visit requests: preferred date, slot, mode, notes, status |
| `newsletter_subscribers` | Newsletter email list (insert public, read/delete admin only) |

All 11 tables have Row Level Security enabled and are published to `supabase_realtime`.

### Functions, triggers and policies

- `handle_new_user()` — trigger on `auth.users` insert; always creates a `client` profile regardless of what the browser sends.
- `guard_user_privileges()` — trigger on `users` update; blocks non-administrators from changing `role`, `status`, `designer_id` or `password_plain` escalation paths.
- `is_admin()` — helper used by admin-only policies and RPC.
- `admin_delete_user(target_id uuid)` — `SECURITY DEFINER` RPC that verifies the caller is an active admin and blocks self-deletion before removing the auth user.
- Representative policies: `listings_select_listed_or_owner_admin`, `reviews_select_published_or_owner`, `projects_select_public`, `inquiries_select_participants`, `site_visits_select_admin`, `activity_logs_select_own_or_admin`, `newsletter_select_admin`.

---

## Security model

- **No privileged key in the browser** — only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` exist in the frontend and on Vercel. `service_role` is never used or committed.
- **Defence in depth** — route guard, context role/ownership/status checks and RLS policies; client-supplied role payloads are ignored.
- **Trigger-enforced invariants** — new accounts are always `client`; non-admins cannot change role/status/studio assignment.
- **Controlled deletion** — `admin_delete_user` checks `is_admin()` and refuses self-deletion.
- **Input hygiene** — shared validators/sanitisers (`client/src/lib/validators.js`, `security.js`), same-origin-only redirect targets, HTTPS-only cover URLs.
- **First-party telemetry** — anonymous inserts into `site_visits`, admin-only reads.
- **No reset flow** — per the brief, there is no forgot-password flow; the admin manages account lifecycle.

### Honest trade-off: plaintext passwords

The project brief explicitly required administrators to be able to view account passwords in the Admin Panel and specified no forgot-password/reset flow. A `password_plain` recovery column therefore exists on `users`, readable only by the account owner or an active admin, and surfaced only in the Admin Users table. It is **not** exported, logged, or shown in any public deliverable. This is a documented risk: a real production launch should remove the column, purge stored secrets and move to a standard reset flow. See Section 09 of the project report for the full risk discussion.

---

## Roles and becoming a mediator

| Role | How it is created | Landing page |
| --- | --- | --- |
| **Client** | Self-registration on `/auth`; the database trigger forces role `client` | `/client-dashboard` |
| **Mediator** | A client requests an upgrade via the "Connect on WhatsApp" CTA; the admin upgrades them on `/admin` → Users → **Upgrade** | `/designer-dashboard` |
| **Admin** | Single seeded Supabase Auth account (`admin@vastuform.in`); no admin signup, no invite code | `/admin` |

When the admin upgrades a client, the account keeps its history and credentials; its role becomes `mediator`, a default studio listing (`<FirstName> & Co.`) is created and linked through `designer_id`, and the activity log records the event. Only active `client` accounts can be upgraded.

---

## Routes

| Route | Access | Page |
| --- | --- | --- |
| `/` | Public | Editorial home — hero, featured studio, Style Explorer, process |
| `/designers` | Public | Studio directory with search, filters and sorting |
| `/designers/:designerId` | Public | Studio profile, case files, guest book, site-visit booking |
| `/auth` | Public | Sign in / create account (client-only), mediator WhatsApp CTA |
| `/inquiry` | Signed-in client | Two-step project brief form |
| `/client-dashboard` | Client | Briefs, threads, saved studios, compare, reviews |
| `/designer-dashboard` | Mediator | Enquiries, portfolio manager, profile editor, site visits |
| `/admin` | Admin | KPIs, analytics, moderation, studios, users, reports, activity log |
| `*` | Public | Not-found page |

---

## KPI definitions

Computed live from Supabase after every snapshot and shown on the Admin overview:

| KPI | Definition |
| --- | --- |
| Registered mediators | Accounts with role `mediator` (equals listed studio profiles) |
| Portfolios uploaded | All projects across studios; sub-counts published / flagged / hidden |
| Client inquiries | All project briefs; pipeline split Pending / Responded / Accepted / Closed |
| Engagement rate | Active client accounts that have sent a brief, written a review or saved at least one studio ÷ all active client accounts |
| Inquiry → project conversion | Inquiries that reached **Accepted** (currently accepted or with an Accepted timeline entry) ÷ all inquiries |

Secondary stats: converted briefs, average public rating, suspended accounts, tracked site visits (from `site_visits`).

---

## Design system

- **Palette**: warm paper `#f6f3ed`, ink `#1c1c20`, terracotta accent `#a65e46`, muted clay `#dba58d`, hairline `#cfc6b8`.
- **Type**: Cormorant Garamond (display serif, italic accents) with Plus Jakarta Sans (UI/body).
- **Language**: "studio" and "case file" on public surfaces, "brief" for inquiries; internal fields remain `designerId` and message `senderRole` is `client` / `designer` for model consistency.
- **Motion**: restrained — cross-fades, reveal-on-scroll, modal/drawer transitions.
- **Accessibility**: semantic landmarks, labelled dialogs, focus-visible states, Escape-to-close, skip-friendly layout.

---

## Project structure

```
.
├── client/                     # React + Vite frontend
│   ├── public/
│   │   ├── deliverables/       # PDF report + MP4 videos (served statically)
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/         # Navbar, Footer, Modal, ConfirmDialog, Toaster, ...
│   │   ├── context/AppContext.jsx
│   │   ├── data/seed.js        # Clean-database seed contract (admin only)
│   │   ├── lib/                # supabase client, mappers, validators, security, constants, format
│   │   ├── pages/              # Home, Directory, DesignerProfile, Auth, Inquiry,
│   │   │                       # ClientDashboard, DesignerDashboard, AdminPanel, NotFound
│   │   └── utils/authConfig.js
│   └── tests/                  # Node test runner: auth-seed, security, validators (24 tests)
├── docs/
│   ├── PRD.md                  # Product requirements document
│   └── screenshots/            # README screenshots captured from the live deployment
├── supabase/
│   ├── schema.sql              # Full schema, policies, triggers, RPC
│   └── migrations/20261224_portal_upgrade.sql
├── vercel.json                 # Install/build/output + SPA rewrites
├── package.json                # Root convenience scripts
└── README.md
```

---

## Getting started

### Prerequisites

Node.js 20+ (tested on Node 24) and npm. A Supabase project is required for live data; the app expects the schema in `supabase/schema.sql` and the migration applied.

### 1. Install

```bash
npm run install:all
```

### 2. Configure environment

Create `client/.env.local`:

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

Only these two variables are used. Never put a `service_role` key in any client env file.

### 3. Run locally

```bash
npm run dev       # Vite dev server
npm run build     # production build to client/dist
npm run preview   # preview the production build
npm test          # 24 unit tests
```

Convenience scripts at the repo root proxy to the `client/` workspace.

---

## Testing and QA

### Automated tests

`npm test` runs the Node built-in test runner over `client/tests/*.test.js` — **24 tests in 3 files, 8 each**, all passing:

| File | Coverage |
| --- | --- |
| `auth-seed.test.js` | Clean-database seed contract: exactly one admin, zero demo accounts; role homes/labels; password verification |
| `security.test.js` | Sanitisation, safe redirects, HTTPS validation, input helpers |
| `validators.test.js` | Studio profile, project/case-file, inquiry/brief, review and site-visit validation rules |

### Scripted browser QA against production

A Playwright (Chromium) pass exercised every role against the live deployment at `https://vastu-and-form.vercel.app` — sign-up/sign-in, directory filters, profile, brief creation, conversation replies, site-visit booking, project add/edit, admin moderation, user upgrade, newsletter and report submission — ending with **zero page errors**. Screenshots and video scenes were captured from that run.

Real defects found and fixed through the release loop (test → commit → push → deploy):

- `markInquiryRead` temporal-dead-zone error on thread open.
- Add-project submit handler passing the wrong argument.
- `consultationToRow` mapper missing on site-visit insert; booking dialog `aria-labelledby` mismatch.
- Review moderation copy promising instant publishing; admin studio controls leaking outside the Portfolios tab.
- Hero "Briefs 00" stat and pluralisation; compare-table layout and saved-studios copy; auth privacy microcopy.

### Clean database after QA

The live database was audited after capture. All temporary QA records (test client account, derived brief, reply, booking, review, enquiry read receipt and logs) were deleted, leaving only:

- `users` / `auth.users`: **2** — Platform Admin (`admin@vastuform.in`) and Suzal Arora (`suzaldigital@gmail.com`, mediator, linked to `Suzal & Co.`)
- `listings`: **1** — Suzal & Co. (featured, listed, with cover)
- `projects`: **4** — The Courtyard House, Studio Verde, Kalka Retreat, The Reading Room (all published showcase case files)
- `inquiries`, `reviews`, `consultation_requests`, `reports`, `inquiry_reads`, `newsletter_subscribers`: **0**
- `activity_logs`: **8** — genuine events only (system initialisation, mediator onboarding and portfolio additions)
- `site_visits`: anonymous page-view telemetry only

The report and videos disclose the temporary QA client and note that its derived records were removed after capture.

---

## Deployment

The project is deployed on Vercel from this repository (production: https://vastu-and-form.vercel.app).

`vercel.json`:

- **Install command**: `npm --prefix client install`
- **Build command**: `npm --prefix client run build`
- **Output directory**: `client/dist`
- **Rewrite**: `/((?!assets/).*)` → `/index.html` (SPA routes), while static files under `/deliverables/` are served directly.

### Required Vercel environment variables

| Name | Scope |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://qmlpeeksiqoescuydhjh.supabase.co` (Production) |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon (public) key |

Redeploy after changing environment variables. In Supabase Auth, email confirmation is disabled for this project so registration signs in immediately; the `handle_new_user` trigger is attached to `auth.users`.

### Supabase setup (from scratch)

1. Create a new Supabase project.
2. Run `supabase/schema.sql` in the SQL editor.
3. Run `supabase/migrations/20261224_portal_upgrade.sql`.
4. Create the single admin user in Supabase Auth (`admin@vastuform.in`) and confirm the matching `public.users` row has `role = 'admin'`, `status = 'active'`.

---

## Deliverables & submission links

For Unified Mentor submission:

1. **GitHub Repository Link** — https://github.com/suzaldigital-dev/vastu-and-form
2. **Detailed Project Report Link** — https://vastu-and-form.vercel.app/deliverables/Vastu-and-Form-Project-Report.pdf
3. **Project Deployed Link** — https://vastu-and-form.vercel.app
4. **Project Explanation Video Link** — https://vastu-and-form.vercel.app/deliverables/Vastu-and-Form-Project-Explanation.mp4
5. **Internship Experience & Feedback Video Link** — https://vastu-and-form.vercel.app/deliverables/Vastu-and-Form-Internship-Feedback.mp4

The **52-page report** covers abstract, problem and requirements, roles and journeys, design system, feature walkthrough, architecture, database/ER model, RLS and security (including the plaintext-password risk), analytics, testing and the defect log, deployment, limitations, future scope, references and appendices (route map, source tree, SQL excerpts, deliverables table and declaration).

---

## Documentation

- [`docs/PRD.md`](docs/PRD.md) — product requirements document: roles, routes, journeys, KPI definitions, data contracts and clean-database rules.
- [`supabase/schema.sql`](supabase/schema.sql) — schema, RLS policies, triggers, RPC and storage policies.
- Project report PDF — linked above; full narrative and diagrams.

---

## Known limitations and future scope

- **Plaintext recovery column** — required by the brief; should be removed in favour of a standard reset flow before any real launch.
- **Client-side image URLs** — case-file covers and gallery items accept HTTPS URLs (with local SVG fallback) rather than a signed upload pipeline; Supabase Storage policies are already defined for a future uploader.
- **Email notifications** — Supabase Auth emails are disabled for the demo; transactional email (brief received, studio replied, visit confirmed) is not sent.
- **Payments / contracts** — no milestone payments or e-signatures; the portal ends at a confirmed brief and site visit.
- **Single admin model** — one seeded admin account; finer-grained moderator permissions are future work.
- **Search** — directory search uses client-side filtering over the snapshot; a Postgres full-text index would suit a larger studio catalogue.
- **Broad phase roadmap** — studio verification workflow, uploads with signed URLs, notification preferences, saved searches, AI-assisted style matching and public API access for studios.

---

## Credits

- **Author**: Suzal Arora — full-stack developer and designer
- **Programme**: Unified Mentor internship project, 2026
- **Photography**: Unsplash (remote imagery with local SVG fallback); studio profile and showcase case files are illustrative.
- **Typefaces**: Cormorant Garamond and Plus Jakarta Sans via Google Fonts.

See Section 15 (References) of the project report for the full bibliography of documentation, libraries and standards consulted.
