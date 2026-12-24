# Vastu & Form — Architect & Interior Designer Portfolio & Client Connect Portal

An editorial portal for India's considered architecture and interior design practices, built as the Unified Mentor internship project. **Vastu & Form** connects three sides of the marketplace: clients discover studios, read real portfolios and send briefs; **mediators** publish properties/portfolios, reply to inquiries and manage their public studio page; the **administrator** verifies mediators, moderates content and monitors portal KPIs.

- **Brand:** Vastu & Form — Architecture & Interiors of India
- **Stack:** React 18 + Vite 6, Tailwind CSS 3, React Router v6, Framer Motion 11, Lucide icons
- **Persistence:** Browser `localStorage` behind a React context (`AppContext`) — ready to swap for a real API
- **Design language:** alabaster (`#F5F3EF`), ink (`#18181B`), terracotta clay (`#A65E46`), bronze accents, hairline borders (`#E5E0D8`), Cormorant Garamond + Plus Jakarta Sans, asymmetric lookbook grids, square edges, restrained editorial motion

> **Deployment status:** the app builds to a static SPA and `vercel.json` is ready, but it has **not** been deployed from this workspace. The existing `.vercel` link belongs to a previous project and deployment has real-world side effects. See [Deployment](#deployment).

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

### Admin account configuration

Exactly **one** account is pre-seeded: the administrator. There are **no seeded client, designer or mediator accounts and no demo logins / demo cards anywhere in the UI**. Configure the administrator in `client/.env.local` (or in the hosting provider's environment settings) before building:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_ADMIN_NAME` | `Platform Admin` | Display name of the seeded administrator |
| `VITE_ADMIN_EMAIL` | `admin@vastuform.demo` | Sign-in email of the seeded administrator |
| `VITE_ADMIN_PASSWORD` | `Admin@1234` | Password for the seeded administrator (hashed with a random salt at seed time; never rendered in the UI) |

The defaults also live in one place: `client/src/utils/authConfig.js`. **Override all three before any real deployment.** The admin password is never displayed in the portal; these defaults are documented here only for local evaluation.

### Initial data and resetting

`client/src/data/seed.js` creates version **2** of the datastore: one active admin, plus empty `designers`, `projects`, `reviews`, `inquiries`, `reports` arrays and a single "initialised" activity-log entry. Any stored database with a different `version` is discarded on boot and reseeded, so older builds' demo accounts are removed automatically.

All data lives under `vf_db_v1` (datastore) and `vf_session_v1` (session). To restore the pristine seed, clear both keys in DevTools → Application → Local Storage and reload; the seed is rebuilt on next load.

---

## 2. Accounts, roles and the mediator process

| Role | How it is created | Landing page |
| --- | --- | --- |
| **Client** | Self-signup on `/auth` (every new registration is forced to role `client`; any role payload is ignored) | `/client-dashboard` |
| **Mediator** | Manually upgraded from `client` by the Admin on `/admin` → Users → **Upgrade** | `/designer-dashboard` |
| **Admin** | The single pre-seeded account from `authConfig.js` (no admin signup, no invite code) | `/admin` |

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
- **One** admin account (from `authConfig.js`), hashed at seed time.
- Empty `designers`, `projects`, `reviews`, `inquiries`, `reports`; one initial activity-log entry.
- All pages handle the empty state: Home adapts its cover, featured strip and guest book; Directory, Inquiry, Client Dashboard, Mediator Dashboard and Admin Panel show designed empty states rather than sample data.
- Remote images use direct `https://images.unsplash.com/photo-…` URLs; `SmartImage` swaps in `public/fallback-architecture.svg` on failure, so there are no broken-image icons.
- Historical demo/seed content (6 studios, 18 projects, demo logins) is **not** part of this build; it exists only in earlier git history.

---

## 5. Security model

The portal is a zero-backend build; the controls below make the client-side prototype behave like a real multi-user portal.

- **Passwords:** never stored in plain text. Each account has a random 16-byte salt and a SHA-256 hash (`salt:password:vastu-form::sha256::v1`) via Web Crypto; constant-time verification. The seeded admin is hashed at seed time.
- **Sessions:** `vf_session_v1` stores a random token, user id and issue/expiry timestamps with a **12-hour TTL**. Expired sessions are cleared on load; suspended or deleted accounts lose their session. Sign-out clears the session.
- **RBAC:** `ProtectedRoute` guards private routes by role (`client`, `mediator`, `admin`); context mutations also re-check the acting user's role, status and resource ownership (e.g. only the owning mediator can edit their profile/projects or reply to their studio's inquiries; the inquiry sender role is derived from the authenticated account, never from a caller-supplied parameter).
- **Signup hardening:** `register()` ignores any `role`, `studio` or `inviteCode` values in the payload and always writes `role: 'client'`. There is no admin signup path and no invite code.
- **Input sanitisation:** free-text fields pass through `sanitizeText` / `sanitizeMultiline`; React escapes all rendered text; there is **no `dangerouslySetInnerHTML`**.
- **Validation:** email, Indian mobile (`^(?:\+91[\s-]?)?[6-9](?:[\s-]?\d){9}$`), name, strong password, project/brief payloads, budget ranges, HTTPS-only image URLs on real hosts.
- **Safe redirects:** post-login `?redirect=` targets must be same-origin absolute paths; `//host`, `https://…`, `/auth…` and backslashes are rejected.
- **Admin credentials:** defined only in `src/utils/authConfig.js` (env-overridable); the password is never rendered on any route and no demo credential list exists in the bundle.

> **Honest limitation:** everything runs in the browser. Client-side hashing, session tokens and role checks enforce the flows consistently in the app, but any real deployment collecting personal data should move `AppContext`'s auth and mutations behind an API (see `docs/PRD.md` §14).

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

With the clean seed all five KPIs are `0` / `0%`; they update as clients sign up, send briefs and reviews, and as the admin upgrades mediators and projects are published.

---

## 7. Folder structure

```
.
├── package.json                 # root scripts (install:all, dev, build, preview, test)
├── vercel.json                  # static SPA build from client/dist + rewrite to index.html
├── .env.local                   # existing local secrets — untouched, not required by this app
├── docs/
│   └── PRD.md                   # product requirements document
└── client/
    ├── index.html               # fonts, meta, title, root
    ├── package.json             # react, react-router-dom v6, framer-motion, lucide-react, vite, tailwind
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
        ├── context/AppContext.jsx   # datastore, auth, RBAC mutations, mediator upgrade, admin actions, toasts
        ├── data/seed.js             # single-admin, empty-collection seed (DB_VERSION = 2)
        ├── utils/authConfig.js      # env-configurable admin credentials (single source of truth)
        ├── lib/
        │   ├── constants.js     # cities, styles, statuses, filters, role labels/homes, WhatsApp link, storage keys
        │   ├── format.js        # area/budget/date formatting, ratings, relative time
        │   ├── security.js      # salted SHA-256, session helpers, sanitizers, safeRedirect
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

### Manual QA performed (production build via `npm run preview`)

| Flow | Result |
| --- | --- |
| Fresh seed after clearing storage | 1 user (`admin@vastuform.demo`, role `admin`), 0 designers/projects/reviews/inquiries; Home renders, no stale "18 projects"/demo copy, no console errors |
| Home with empty directory | Cover switches to onboarding panel; featured strip shows "first studios are being onboarded" with client signup + WhatsApp mediator CTA; guest book hidden |
| Auth page | "Create your account" shows exactly name, email, mobile, city, password, confirm — no role picker, no demo cards, no invite-code field; CTA text **"Wanna sign in as a Mediator and sell properties?"** and **"Connect on WhatsApp"** link with exact `wa.me` URL, `target="_blank"`, `rel="noopener noreferrer"` |
| Client signup | Valid registration creates `role: 'client'`, lands on `/client-dashboard`; empty states render; stored user has no plaintext password |
| Admin login → `/admin` | KPI strip shows 0s; Users tab list shows admin + new client; role filter includes Mediators |
| Upgrade client → mediator | Confirm dialog explains consequences; after confirm the user becomes `mediator` with a linked studio profile (`<First> & Co.`), activity log + toast confirm, table badge updates |
| Mediator login | Lands on `/designer-dashboard`; empty inquiries/portfolio states render; Studio profile saves successfully; `/admin` redirects back to the mediator desk (RBAC) |
| Directory & public profile with a mediator | Card and profile render with `Verification pending` credentials and empty-portfolio copy; no console errors |
| Automated suite / build | `npm test` 24/24 pass; `npm run build` succeeds (Vite 6.4.6) |

### Earlier QA retained

Prior full-flow browser QA (directory filters, inquiry submission, dashboards, reviews, reports, admin moderation) was executed against the earlier seeded build; the underlying flows and components are unchanged apart from the role rename (`designer` → `mediator`), client-only registration and the new admin upgrade action, which were reverified as above. Bugs fixed then and still in force: mount-only page transitions (no exit-phase AnimatePresence on routes/tabs) to avoid blank pages after auth redirects; mobile-format studio phone validation.

---

## 9. Design system notes

- Tokens live in `client/tailwind.config.js` and `client/src/index.css` (`stone`, `ink`, `clay`, `bronze`, `line`, `forest`).
- Typography: Cormorant Garamond (display, italic clay accents) and Plus Jakarta Sans (UI/body). Tracking tokens `tracking-editorial` (0.22em) and `tracking-wide2` (0.32em).
- Components: square-cornered buttons (`.btn`, `.btn-primary`, `.btn-outline`, `.btn-clay`, `.btn-light`), `.field`, `.field-label`, `.field-error`, `.chip`, `.badge`, `.table-editorial`, `.eyebrow`, `.editorial-link`, `.image-zoom`, `.display-section`.
- Motion: shared ease `[0.22, 1, 0.36, 1]`, `Reveal` scroll reveals, shared `layoutId` indicators for tabs/status filters/auth mode, image zoom on hover, animated pipeline/city bars, modal and toast transitions; `prefers-reduced-motion` respected.
- Accessibility: skip link, semantic landmarks, labelled fields, `aria-invalid` / `role="alert"` errors, `aria-pressed` chips, tab/tabpanel roles, focus-visible styles, dialog labelling, Escape-to-close.

---

## 10. Deployment

`vercel.json` configures a static Vite SPA: install `client`, build `client/dist`, rewrite non-asset paths to `/index.html` (so deep links like `/designers/d-…` work on refresh).

**Not deployed yet.** The repository's `.vercel` directory is linked to an earlier project. Publishing from this workspace would replace that deployment, so it is intentionally left for explicit confirmation. Before deploying, set `VITE_ADMIN_NAME`, `VITE_ADMIN_EMAIL` and `VITE_ADMIN_PASSWORD` in the hosting project's environment variables so the seeded admin is not the documented default. When approved, either:

1. Run `vercel --prod` from the repo root (uses the existing link — confirm the target project first), **or**
2. Create/link a dedicated Vercel project, e.g. `vercel link --project vastu-and-form` then `vercel --prod`.

Any static host works equally well (Netlify, Cloudflare Pages, GitHub Pages with SPA fallback): build command `npm --prefix client run build`, output `client/dist`. Because routing is history-based, the host must rewrite unknown paths to `index.html`.

Before a public launch with real user data: move auth and writes to a server/API, serve over HTTPS with security headers, set real admin credentials, and add rate limiting to auth and report endpoints.

---

## 11. Documentation

- `docs/PRD.md` — full product requirements document: objectives, personas, KPI formulas, page-by-page specifications, user flows, data model, validation and security rules, design and motion system, seed inventory, acceptance criteria, limitations and roadmap (updated for the single-admin seed, client-only signup and mediator upgrade model).
