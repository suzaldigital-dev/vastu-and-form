# Vastu & Form — Architect & Interior Designer Portfolio & Client Connect Portal

An editorial portal for India's considered architecture and interior design practices, built as the Unified Mentor internship project. **Vastu & Form** connects three sides of the marketplace: clients discover studios, read real portfolios and send briefs; **mediators** publish properties/portfolios, reply to inquiries and manage their public studio page; the **administrator** verifies mediators, moderates content and monitors portal KPIs.

- **Brand:** Vastu & Form — Architecture & Interiors of India
- **Stack:** React 18 + Vite 6, Tailwind CSS 3, React Router v6, Framer Motion 11, Lucide icons, `@supabase/supabase-js` v2
- **Backend:** Supabase project `vastu-and-form-portal` (Auth, Postgres with Row Level Security, Realtime) behind a React context (`AppContext`)
- **Design language:** alabaster (`#F5F3EF`), ink (`#18181B`), terracotta clay (`#A65E46`), bronze accents, hairline borders (`#E5E0D8`), Cormorant Garamond + Plus Jakarta Sans, asymmetric lookbook grids, square edges, restrained editorial motion

> **Deployment status:** live at **https://vastu-and-form.vercel.app** on the dedicated Vercel project `vastu-and-form`. The app needs two environment variables in Vercel — `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` — before the deployed build can reach Supabase. See [Deployment](#10-deployment).

---

## 1. Quick start

Requirements: Node.js 20 or newer (tested on Node 24), npm.

```bash
# from the repository root
npm run install:all     # installs root + client dependencies
npm run dev             # starts Vite at http://localhost:5173
```

Other root scripts:

```bash
npm run build           # production build in client/dist
npm run preview         # serve the production build at http://localhost:4173
npm test                # run the unit test suite (validators, security, auth/seed)
```

The `client/` folder is a standalone package, so these also work from inside it: `npm run dev`, `npm run build`, `npm run preview`, `npm test`.

### Supabase configuration

Create `client/.env.local` (already ignored by git) with the **Project URL** and **anon public key** from Supabase Dashboard → Project Settings → API for the `vastu-and-form-portal` project:

```bash
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
```

Only the anon key ever reaches the browser. **Never put the `service_role` key in `client/.env.local`, in Vercel, or anywhere in this repo** — the browser client relies on Row Level Security, not on a privileged key. Without these variables the app shows an empty, read-only portal and sign-in/sign-up return a "backend is not configured" message.

The new project (`vastu-and-form-portal`, ref `qmlpeeksiqoescuydhjh`, region `ap-south-1`) has been initialised with `supabase/schema.sql`:

- **Tables:** `users` (profile + role, keyed to `auth.users.id`), `listings` (mediator studio profiles), `projects`, `inquiries`, `reviews`, `reports`, `activity_logs`, `site_visits` (page-visit analytics shown as an Admin KPI).
- **Triggers:** `handle_new_user` creates a `client` profile for every new Auth user and ignores any role in signup metadata; `guard_user_privileges` blocks non-admin changes to `role`, `status` and `designer_id`.
- **RPC:** `admin_delete_user(target_id)` is `SECURITY DEFINER`, verifies the caller is an active admin, and deletes the Auth user so profiles, listings, projects, inquiries, reviews and reports cascade — no `service_role` key is needed in the frontend.
- **RLS:** enabled on all tables. Public read for listings/projects/reviews, own-or-admin users, owner-or-admin listings/projects, inquiry participants, client inserts, admin moderation, public insert / admin select for `site_visits`, public insert for anonymous visits.
- **Realtime:** all eight tables are in the `supabase_realtime` publication; the app subscribes to `postgres_changes` and refreshes its snapshot.
- **Auth setting:** **Confirm email** must stay **OFF** in Authentication → Sign In / Providers so signup returns an active session immediately (all accounts are client accounts; no email confirmation step is used).

### Admin account

Exactly **one** account is seeded: the administrator, created directly in Supabase Auth (`admin@vastuform.in`, confirmed). There are **no seeded client, designer or mediator accounts and no demo logins / demo cards anywhere in the UI**. In Supabase mode `client/src/utils/authConfig.js` only mirrors the admin email for docs and the LocalStorage fallback used by unit tests; the real credential lives in Supabase Auth.

To recreate the admin on a fresh project: create the user in Authentication → Users → **Add user** (email `admin@vastuform.in`, auto-confirm), then promote its `public.users` row:

```sql
update public.users set role = 'admin', name = 'Platform Admin', city = 'New Delhi'
where email = 'admin@vastuform.in';
```

The admin password is never displayed in the portal; change the default password before any real launch.

### Initial data and resetting

The database starts with the single admin profile and one "initialised" row in `activity_logs`; `listings`, `projects`, `inquiries`, `reviews`, `reports` and `site_visits` are empty. Legacy browser-only data from older builds (`vf_db_v1`, `vf_session_v1`) is cleared automatically on boot. To reset the portal, delete rows in the new Supabase project's Table Editor (or via SQL targeting `qmlpeeksiqoescuydhjh`) and keep only the admin row in `public.users` / `auth.users`. **Never run SQL against any other Supabase project.**

---

## 2. Accounts, roles and the mediator process

| Role | How it is created | Landing page |
| --- | --- | --- |
| **Client** | Self-signup on `/auth` (every new registration is forced to role `client`; any role payload is ignored) | `/client-dashboard` |
| **Mediator** | Manually upgraded from `client` by the Admin on `/admin` → Users → **Upgrade** | `/designer-dashboard` |
| **Admin** | The single seeded Supabase Auth account `admin@vastuform.in` (confirmed via SQL/config; no admin signup, no invite code) | `/admin` |

**Becoming a mediator:** below the sign-in / sign-up form on `/auth` there is a CTA — *"Wanna sign in as a Mediator and sell properties?"* with a **Connect on WhatsApp** button pointing to:

```
https://wa.me/919817991934?text=Hi%2C%20I%20want%20to%20join%20as%20a%20Mediator%20and%20list%20properties%20on%20your%20portal.
```

The link opens in a new tab with `rel="noopener noreferrer"`. The same link appears in the Directory "For mediators" band and the Home closing CTA / empty-directory panel. After the request is verified on WhatsApp, the Admin upgrades the user: `adminUpgradeToMediator(userId)` changes the role to `mediator`, creates a default public studio profile (`<FirstName> & Co.`) and links it through `designerId`, so the existing mediator dashboard, portfolio manager and public profile work immediately. Only active `client` accounts can be upgraded; the account keeps its history and sign-in credentials. The activity log records the upgrade.

The directory and portfolio pages use "studio" language for mediator profiles; stored project/review/inquiry fields remain `designerId`, and message `senderRole` remains `client` / `designer` internally so the conversation model stays consistent.

---

## 3. Pages and routes

Eight interconnected pages, every one responsive and linked from navigation, footer and in-page CTAs.

| # | Page | Route | Access | Highlights |
| --- | --- | --- | --- | --- |
| 1 | **Home** | `/` | Public | Magazine-style cover that adapts to an empty or populated directory, studio index, interactive Design Styles selector (6 styles), featured studios (or a "first studios are being onboarded" editorial panel), process, guest-book quotes when reviews exist, closing CTA, newsletter validation |
| 2 | **Directory** | `/designers` | Public | Search, city / budget / experience / style filters, sorting, URL-synced state, empty state with reset, "For mediators" WhatsApp CTA |
| 3 | **Designer/Mediator Profile** | `/designers/:designerId` | Public | Editorial hero, COA/IIID credentials, bio, services, awards, published portfolio with Case File lightbox, guest-book reviews with histogram, review editor for signed-in clients, save-studio, report profile/review/project |
| 4 | **Auth** | `/auth` | Public | Sign in / Create account tabs, client-only signup (no role picker, no demo accounts, no invite code), password strength meter, safe `?redirect=` handling, **Mediator WhatsApp CTA** directly below the form |
| 5 | **Inquiry — Project Brief** | `/inquiry?designer=<id>` | Client only | Step 01 studio picker (with a graceful empty state when no studios are listed), Step 02 validated brief form with sticky studio summary, redirects to the new brief on the client dashboard |
| 6 | **Client Dashboard** | `/client-dashboard` | Client only | KPI strip, tabs: **Project briefs** (thread, timeline, replies, close), **Saved studios**, **My reviews**. Deep link `?inquiry=<id>` |
| 7 | **Mediator Dashboard** | `/designer-dashboard` | Mediator only | KPI strip, tabs: **Client inquiries** (reply, mark responded, accept, close), **Portfolio** (add/remove projects, status badges), **Studio profile** (public page editor). Route guard role is `mediator` |
| 8 | **Admin Panel** | `/admin` | Admin only | Five KPI cards (Registered mediators, Portfolios uploaded, Client inquiries, Engagement rate, Inquiry→project conversion), pipeline & city charts, **Users** (search, role filter, **Upgrade client → mediator**, suspend / reactivate / delete), **Portfolios**, **Reports**, **Activity log** |
| — | **Not Found** | `*` | Public | Editorial 404 with links to the cover, directory, dashboard and inquiry |

Role guards live in `components/ProtectedRoute.jsx`: anonymous visitors to a private route are sent to `/auth?redirect=<path>&reason=auth`; signed-in users who lack the role are redirected to their own desk (`ROLE_HOME[role]`).

---

## 4. Feature summary

### Client
- Register (full name, email, 10-digit Indian mobile, city, strong password, confirm password) — always as `client`.
- Browse the directory with URL-synced filters and sort; save studios to a persistent shortlist.
- Send a validated project brief (area 100–10,00,000 sq.ft., budget ₹1–5,000 Lakhs, timeline, ≥30-character requirements).
- Track each brief through **Pending → Responded → Accepted → Closed**, reply on the same thread, close/archive it.
- Write one review per studio (rating, headline, project, 20–1,200 characters) and edit it later.
- Report a studio, project or review.

### Mediator (upgraded client)
- Work the inquiry inbox: filter by status, reply (Pending auto-moves to Responded), mark Responded, Accept project, Close.
- Publish portfolio projects with cover image, case-file description, material palette, optional gallery; remove projects.
- Edit the public studio/mediator profile (identity, bio, practice details, credentials, specialisations, styles, budget range, services, awards, cover URL).

### Admin
- Live KPIs computed from the datastore (see §6).
- Account management: search and filter users; **upgrade an active client to mediator** (requires confirmation; creates the studio profile); suspend (revokes the session on next load, blocks sign-in), reactivate, delete with cascading cleanup. Admins cannot suspend or delete themselves; the last admin cannot be removed.
- Portfolio moderation: Publish, Flag or Hide any project; only `published` projects appear publicly.
- Report moderation: resolve or dismiss with a 5–300-character note.
- Audit trail of every significant action, including mediator upgrades.

### Initial state (no fake seeded marketplace)
- **One** admin account (`admin@vastuform.in`) in Supabase Auth with a `public.users` profile whose role is `admin`.
- Empty `listings`, `projects`, `reviews`, `inquiries`, `reports`; one initial activity-log entry; `site_visits` fills as pages are visited.
- All pages handle the empty state: Home adapts its cover, featured strip and guest book; Directory, Inquiry, Client Dashboard, Mediator Dashboard and Admin Panel show designed empty states rather than sample data.
- Remote images use direct `https://images.unsplash.com/photo-…` URLs; `SmartImage` swaps in `public/fallback-architecture.svg` on failure, so there are no broken-image icons.
- Historical demo/seed content (6 studios, 18 projects, demo logins) is **not** part of this build; it exists only in earlier git history.

---

## 5. Security model

Authentication and persistence now live in Supabase; the controls below are enforced both in the UI and by Postgres.

- **Passwords & sessions:** handled by Supabase Auth (bcrypt hashing server-side; passwords never touch app storage or logs). The browser holds only the normal Supabase session, refreshed automatically and cleared on sign-out. Suspended or deleted accounts are signed out on the next snapshot/realtime update, and login is blocked with an explanatory error.
- **RBAC in depth:** `ProtectedRoute` guards private routes by role (`client`, `mediator`, `admin`); `AppContext` re-checks the acting user's role, status and resource ownership before every mutation; Row Level Security policies repeat the same rules in Postgres (e.g. only the owning mediator can edit their listing/projects or reply to their studio's inquiries; clients insert inquiries/reviews only for themselves).
- **Privilege-escalation guards:** `handle_new_user` always creates `role = 'client'` from Auth metadata (role/studio/invite fields are ignored); `guard_user_privileges` rejects non-admin changes to `role`, `status` or `designer_id`; `public.is_admin()` gates every admin policy and the `admin_delete_user` RPC (which also blocks self-deletion).
- **No privileged key in the browser:** only `VITE_SUPABASE_URL` and the anon public key are used. The `service_role` key is never embedded, logged or committed; hard-deleting an Auth user is done through the admin-only `SECURITY DEFINER` RPC after verifying `is_admin()`.
- **Input sanitisation:** free-text fields pass through `sanitizeText` / `sanitizeMultiline`; React escapes all rendered text; there is **no `dangerouslySetInnerHTML`**.
- **Validation:** email, Indian mobile (`^(?:\+91[\s-]?)?[6-9](?:[\s-]?\d){9}$`), name, strong password, project/brief payloads, budget ranges, HTTPS-only image URLs on real hosts — enforced in the forms/context and, for enums/lengths/ownership, in the database constraints and RLS.
- **Safe redirects:** post-login `?redirect=` targets must be same-origin absolute paths; `//host`, `https://…`, `/auth…` and backslashes are rejected.
- **Admin credentials:** the single admin is a confirmed Supabase Auth user (`admin@vastuform.in`); the password is never rendered on any route and no demo credential list exists in the bundle.

> **Remaining hardening before a public launch:** rotate the default admin password, restrict allowed redirect URLs in Supabase Auth settings, review Auth rate limits, and move image hosting off hotlinked Unsplash URLs. `site_visits` uses a simple anonymous insert policy; tighten or sample it if traffic grows.

---

## 6. KPI definitions

Shown live on the Admin Panel overview, recomputed from the datastore after every action:

| KPI | Definition |
| --- | --- |
| Registered mediators | User accounts with role `mediator` (also equals the number of listed studio profiles) |
| Portfolios uploaded | All projects across studios; sub-counts published · flagged · hidden |
| Client inquiries | All project briefs; pipeline chart splits Pending / Responded / Accepted / Closed |
| Engagement rate | Active client accounts that have sent a brief, written a review or saved at least one studio ÷ all active client accounts |
| Inquiry → project conversion | Inquiries that have reached **Accepted** (currently Accepted or with an Accepted entry in history) ÷ all inquiries |

With the clean seed all five KPIs are `0` / `0%`; they update live (via Supabase snapshots + Realtime) as clients sign up, send briefs and reviews, and as the admin upgrades mediators and projects are published. The Overview also shows a **Site visits** count from `site_visits`.

---

## 7. Folder structure

```
.
├── package.json                 # root scripts (install:all, dev, build, preview, test)
├── vercel.json                  # static SPA build from client/dist + rewrite to index.html
├── .env.local                   # existing local secrets — untouched, not required by this app
├── supabase/
│   └── schema.sql               # tables, triggers, admin_delete_user RPC, RLS policies, realtime (new project only)
├── docs/
│   └── PRD.md                   # product requirements document
└── client/
    ├── index.html               # fonts, meta, title, root
    ├── .env.local               # VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (git-ignored)
    ├── package.json             # react, react-router-dom v6, framer-motion, lucide-react, @supabase/supabase-js v2, vite, tailwind
    ├── vite.config.js           # build + manualChunks (react, motion, icons, router, vendor)
    ├── tailwind.config.js       # design tokens (stone, ink, clay, line, fonts, tracking)
    ├── postcss.config.js
    ├── public/
    │   ├── favicon.svg
    │   └── fallback-architecture.svg
    ├── tests/
    │   ├── validators.test.js   # email, phone, name, URLs, passwords, budgets, payloads
    │   ├── security.test.js     # hashing, verification, sanitizers, safe redirects
    │   └── auth-seed.test.js    # single-admin seed, client-only register, no demo UI, WhatsApp CTA, role constants
    └── src/
        ├── main.jsx
        ├── App.jsx              # routes, page transition, scroll manager, loading guard
        ├── index.css            # editorial design system & component classes
        ├── context/AppContext.jsx   # Supabase snapshot, auth session, realtime sync, RBAC mutations, mediator upgrade, admin actions, toasts
        ├── data/seed.js             # LocalStorage-fallback seed used by unit tests (DB_VERSION = 2)
        ├── utils/authConfig.js      # documented admin defaults / fallback (single source of truth for tests)
        ├── lib/
        │   ├── constants.js     # cities, styles, statuses, filters, role labels/homes, WhatsApp link, storage keys
        │   ├── format.js        # area/budget/date formatting, ratings, relative time
        │   ├── security.js      # sanitizers, safeRedirect, fallback hashing/session helpers
        │   ├── supabaseClient.js    # browser Supabase client from VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
        │   ├── supabaseMappers.js   # snake_case row <-> camelCase app model converters
        │   └── validators.js    # field validators for auth, briefs, projects, budgets
        ├── components/
        │   ├── Navbar.jsx / Footer.jsx / Logo.jsx
        │   ├── DesignerCard.jsx / SmartImage.jsx / RatingStars.jsx
        │   ├── ProtectedRoute.jsx / LoadingScreen.jsx / Toaster.jsx
        │   ├── Modal.jsx / ConfirmDialog.jsx / ReportModal.jsx
        │   ├── InquiryConversation.jsx / StatusTimeline.jsx
        │   └── Reveal.jsx / EmptyState.jsx
        └── pages/
            ├── Home.jsx
            ├── Directory.jsx
            ├── DesignerProfile.jsx
            ├── Auth.jsx
            ├── Inquiry.jsx
            ├── ClientDashboard.jsx
            ├── DesignerDashboard.jsx
            ├── AdminPanel.jsx
            └── NotFound.jsx
```

---

## 8. Testing

### Automated tests

`npm test` runs **24** unit tests on Node's built-in test runner (`node --test`) with no extra dependencies:

- `tests/validators.test.js` — email, Indian phone (with/without `+91`, spaces and hyphens), name, HTTPS-only image URLs, password policy and strength meter, budget ranges, project payload validation, client brief validation.
- `tests/security.test.js` — salted SHA-256 determinism and salt uniqueness, password verification, ID uniqueness, text/multiline/email/phone sanitizers against markup, nested tags, `javascript:` and `onerror=`, and `safeRedirect` rejection cases.
- `tests/auth-seed.test.js` — seed has exactly one active admin and no client/mediator/designer accounts; admin password exists only as a verifying salted hash; collections start empty; role labels/homes and the exact WhatsApp URL; auth page has no demo/role/invite-code UI and contains the exact CTA copy, safe link attributes and `MessageCircle` icon; `AppContext` forces `role: 'client'` and ignores caller-supplied roles, and exposes `adminUpgradeToMediator`.

### Manual QA performed against the live Supabase project (production build via `npm run preview`)

| Flow | Result |
| --- | --- |
| Public home & directory (anonymous) | Home renders empty-directory onboarding; Directory lists only real Supabase listings (0 initially); anonymous `site_visits` rows are inserted |
| Auth page | Client-only "Create your account" fields (name, email, mobile, city, password, confirm), no role picker/demo cards; WhatsApp mediator CTA exact link/attributes; microcopy updated to Supabase |
| Client signup | `test.client@vastuform.in` created via Supabase Auth, `public.users` profile auto-created as `client`, lands on `/client-dashboard` (no confirmation email needed) |
| Admin login → `/admin` | `admin@vastuform.in` lands on `/admin`; KPIs read live Supabase data; Site visits KPI increments per page view; Users tab lists real accounts |
| Upgrade client → mediator | Admin confirms upgrade; `listings` default studio profile created and `users.designer_id` linked; table badge updates; mediator login lands on `/designer-dashboard` |
| Mediator studio profile & portfolio | Saved tagline/state updates `listings` (public profile immediately shows them); added “The Courtyard House” project → visible on public profile and in directory counts |
| Client save studio, brief & review | Save studio toggles `users.saved_designers`; brief inserts into `inquiries` and redirects to client dashboard with thread; 5-star review upserts into `reviews` and shows in guest book |
| Inquiry conversation & status | Mediator reply appends message and auto-moves `Pending → Responded`; “Accept project” moves to `Accepted` with timeline history; client sees accepted thread and reply |
| Reports & moderation | Client submits profile report → `reports`; admin resolves with note → status `resolved` and audit log entry |
| Suspend & delete | Suspended client login is rejected with “suspended by the administrator” and no session persists; admin permanently deletes client and mediator via `admin_delete_user` RPC → cascade removes listings/projects/inquiries/reviews/reports; only admin remains |
| Automated suite / build | `npm test` 24/24 pass; `npm run build` succeeds (Vite 6.4.6) |
| Database cleanliness after QA | `users=1` (admin only), `listings=projects=inquiries=reviews=reports=0`, `site_visits=0`, `activity_logs=1` (initial system entry) |

Bugs fixed during this round: `@supabase/supabase-js` was upgraded from 2.47.0 to 2.121.0 to avoid a `Maximum call stack size exceeded` recursion in the older realtime/auth client; the account-status guard now re-fetches the profile before signing out so a stale snapshot cannot log out a valid session; Confirm email was verified OFF and saved in the new project dashboard.

Earlier QA retained: mount-only page transitions (no exit-phase AnimatePresence on routes/tabs) to avoid blank pages after auth redirects; mobile-format studio phone validation.

---

## 9. Design system notes

- Tokens live in `client/tailwind.config.js` and `client/src/index.css` (`stone`, `ink`, `clay`, `bronze`, `line`, `forest`).
- Typography: Cormorant Garamond (display, italic clay accents) and Plus Jakarta Sans (UI/body). Tracking tokens `tracking-editorial` (0.22em) and `tracking-wide2` (0.32em).
- Components: square-cornered buttons (`.btn`, `.btn-primary`, `.btn-outline`, `.btn-clay`, `.btn-light`), `.field`, `.field-label`, `.field-error`, `.chip`, `.badge`, `.table-editorial`, `.eyebrow`, `.editorial-link`, `.image-zoom`, `.display-section`.
- Motion: shared ease `[0.22, 1, 0.36, 1]`, `Reveal` scroll reveals, shared `layoutId` indicators for tabs/status filters/auth mode, image zoom on hover, animated pipeline/city bars, modal and toast transitions; `prefers-reduced-motion` respected.
- Accessibility: skip link, semantic landmarks, labelled fields, `aria-invalid` / `role="alert"` errors, `aria-pressed` chips, tab/tabpanel roles, focus-visible styles, dialog labelling, Escape-to-close.

---

## 10. Deployment

`vercel.json` configures a static Vite SPA: install `client`, build `client/dist`, rewrite non-asset paths to `/index.html` (so deep links like `/designers/<id>` work on refresh).

**Live:** https://vastu-and-form.vercel.app — Vercel project **`vastu-and-form`** (`prj_6GgmCJHhz4YUckh1BiobFgKXj6XY`), Git repo `suzaldigital-dev/vastu-and-form` (`main` tracks `vastu/main`). The old portfolio project `unified-mentor-portfolio-review` and old Supabase project `sam` were left untouched.

### Required Vercel environment variables

Add these in Vercel → project `vastu-and-form` → Settings → Environment Variables (Production, and Preview/Development if wanted), then **redeploy** so Vite bakes them into the bundle:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://qmlpeeksiqoescuydhjh.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | the **anon public** key from the `vastu-and-form-portal` project (Project Settings → API). Never use the `service_role` key here. |

The same two values already sit in the local, git-ignored `client/.env.local` for local builds. After redeploying, verify the deployed URL: admin sign-in (`admin@vastuform.in`), client signup, admin upgrade → mediator desk, and a brief/reply thread.

Any static host works equally well (Netlify, Cloudflare Pages, GitHub Pages with SPA fallback): build command `npm --prefix client run build`, output `client/dist`, with the same two env vars. Because routing is history-based, the host must rewrite unknown paths to `index.html`.

Before a public launch with real user data: change the default admin password, configure Supabase Auth redirect URLs and rate limits, and consider self-hosted media instead of hotlinked Unsplash images.

---

## 11. Documentation

- `docs/PRD.md` — full product requirements document: objectives, personas, KPI formulas, page-by-page specifications, user flows, data model, validation and security rules, design and motion system, seed inventory, acceptance criteria, limitations and roadmap (updated for the single-admin seed, client-only signup and mediator upgrade model).
