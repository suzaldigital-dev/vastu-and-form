# Product Requirements Document (PRD)

## Vastu & Form — Architect & Interior Designer Portfolio & Client Connect Portal

| Field | Detail |
| --- | --- |
| Project | Unified Mentor internship project — Architect & Interior Designer Portfolio & Client Connect Portal |
| Brand | **Vastu & Form** — Architecture & Interiors of India |
| Document version | 1.1 (December 2026) |
| Product type | Editorial directory + portfolio showcase + client–mediator connect portal |
| Platforms | Responsive web (mobile-first, tablet, desktop) |
| Technology | React 18 (Vite 6), Tailwind CSS 3, React Router v6, Framer Motion 11, Lucide React, `@supabase/supabase-js` v2; Supabase Auth, Postgres with Row Level Security and Realtime behind an app context |
| Status | Feature-complete, production build passing, 24 unit tests passing, browser QA complete against Supabase; deployed to Vercel (pending env vars + redeploy for production sync) |
| Live URL | https://vastu-and-form.vercel.app |

---

## 1. Overview

### 1.1 Problem

Clients in India looking for architects and interior designers face a fragmented discovery process: social-media mood boards, unverifiable credentials and word of mouth. There is no calm, curated place where they can compare real practices by city, style, budget and credentials, study completed projects in depth, and start a structured conversation. Property owners, agents and studio mediators, in turn, lack a dignified portfolio home that turns interest into a qualified brief whose budget, area, timeline and requirements are known up front. Platform operators need a way to keep portfolios and accounts trustworthy.

### 1.2 Solution

**Vastu & Form** presents a curated directory of Indian studios in the language of an architecture annual: generous typography, project case files, credential badges (COA, IIID), typical budget bands in ₹ Lakhs, and design-style filters. On top of the directory it connects the three sides of the marketplace:

- **Clients** self-register, discover studios, save shortlists, study case files, read guest-book reviews, write reviews of their own, send validated project briefs and track each conversation to its outcome.
- **Mediators** — clients verified over WhatsApp and upgraded by the administrator — manage an inquiry desk (reply, respond, accept, close), publish and remove portfolio/property projects, and edit their public studio profile.
- **Administrators** monitor live KPIs, manage accounts (upgrade a client to mediator, suspend, reactivate, delete), moderate portfolio visibility (publish, flag, hide), resolve or dismiss client reports, and audit every action.

The portal ships with a deliberately clean starting state: **one** pre-seeded administrator account and no dummy client, mediator or designer accounts. Realistic Indian portfolio content is created through the mediator flow (or retained in earlier git history for reference).

### 1.3 Goals / success criteria

1. Eight interconnected pages, all responsive, reachable from navigation, footer, in-page CTAs and deep links.
2. A working end-to-end inquiry flow from studio discovery to accepted project.
3. An editorial portfolio experience realistic to Indian architecture and interior design, with case-file lightboxes, ₹ Lakh budgets, COA/IIID credentials and no placeholder or lorem text; the clean seed lets onboarded mediators populate it with real work.
4. Proper validation and secure authentication / authorization patterns on every form and role boundary.
5. KPIs visible to the operator and computed from live data.
6. Fully tested: automated unit tests for validation/security/auth/seed logic, production build, and manual browser QA across all roles.
7. A PRD document and README ready for evaluation, plus a static deployment configuration that can be released once the user approves the deployment target.

---

## 2. Target users and personas

| Role | Representative persona | Primary needs | Access |
| --- | --- | --- | --- |
| **Client** | Aarav Khanna, homeowner in Delhi NCR planning a ₹46 L apartment renovation | Compare studios honestly; understand budgets; keep one organised thread per project; know whether a studio has replied or accepted | Public pages + `client-dashboard` + `/inquiry` |
| **Mediator** | Meera Kapoor, principal of Studio Aangan, Mumbai (14 years, COA registered, IIID member), upgraded from a client account after a WhatsApp request | A public profile that reflects the studio's voice; list properties/projects; respond to qualified enquiries quickly and convert interest | Public pages + `designer-dashboard` |
| **Admin** | Platform Admin — the single pre-seeded account configured in `authConfig.js` | Keep accounts and portfolios trustworthy; verify and upgrade mediators; see portal health; keep an audit trail for every decision | Public pages + `/admin` |
| **Moderator (same as Admin)** | — | Review reports from clients on studios, projects and reviews | Admin Panel → Reports |
| **Visitor** | First-time visitor from search or referral | Understand the proposition and the standard within seconds; browse the directory without an account; ask about becoming a mediator on WhatsApp | Public pages only |

---

## 3. KPIs and definitions

Displayed as the five-card strip at the top of `/admin` and recomputed from the datastore after every mutation.

| # | KPI | Formula | Supporting notes shown in UI |
| --- | --- | --- | --- |
| 01 | Registered mediators | Count of user accounts with role `mediator` | Studio profiles listed across the six cities |
| 02 | Portfolios uploaded | Count of all project records | published · flagged · hidden breakdown |
| 03 | Client inquiries | Count of all inquiry records | Pending · Responded · Accepted breakdown (Closed in pipeline chart) |
| 04 | User engagement rate | Active client accounts with ≥1 inquiry, ≥1 review, or ≥1 saved studio ÷ all active client accounts | engaged count of active clients |
| 05 | Inquiry → project conversion rate | Inquiries whose current status is `Accepted` or whose status history contains an `Accepted` entry ÷ all inquiries | converted count of total inquiries |

Additional operator signals on the overview: full inquiry pipeline bars, converted briefs, average weighted rating across reviewed studios, suspended account count, directory footprint by city (studios and published projects), open moderation queue preview, recent activity feed.

Seed baseline: **all five KPIs are `0` / `0%`** — the clean seed has one admin, no mediators, no projects, no inquiries. KPIs update as clients sign up, send briefs and reviews, and as the admin upgrades mediators who publish work.

---

## 4. Information architecture and navigation

### 4.1 Routes

| Route | Page | Guard |
| --- | --- | --- |
| `/` | Home | Public |
| `/designers` | Directory | Public (filters/sort in query string) |
| `/designers/:designerId` | Designer/Mediator Profile (portfolio, reviews, about, case-file lightbox) | Public |
| `/auth` | Auth (sign in / create client account, mediator WhatsApp CTA, no role picker, no demo accounts) | Public; signed-in users are redirected to their desk or safe `redirect` |
| `/inquiry` | Project Brief (optional `?designer=<id>`) | `roles=['client']` |
| `/client-dashboard` | Client Dashboard (optional `?inquiry=<id>`) | `roles=['client']` |
| `/designer-dashboard` | Mediator Dashboard (optional `?inquiry=<id>`) | `roles=['mediator']` |
| `/admin` | Admin Panel | `roles=['admin']` |
| `*` | Not Found (404) | Public |

### 4.2 Navigation

- Top issue strip (`Issue 04 — The Indian Home Edit`, `EST. 2026`), logo lockup with monogram, primary links (Home, Studios, The Standard, Design Styles, How It Works), role-aware account/dashboard link (e.g. "Mediator desk"), Sign in / Sign out, and a full-screen mobile menu.
- Footer: brand statement, explore links, design styles, account/dashboard links (Client Dashboard, Mediator Dashboard, Admin Command Panel), studio contact (`hello@vastuform.in`), newsletter field with validation, legal microcopy.
- All private routes return anonymous visitors to `/auth?redirect=<encoded path>&reason=auth` and return signed-in users with the wrong role to `ROLE_HOME[role]` (`client` → `/client-dashboard`, `mediator` → `/designer-dashboard`, `admin` → `/admin`).

---

## 5. Page-level specifications

### 5.1 Home (`/`)

Purpose: communicate the editorial proposition and funnel visitors to studios or the inquiry flow.

- Issue strip + masthead; split hero with headline "Space, composed with intent." (italic clay accent), editorial eyebrow, cover image, primary CTA to the directory, secondary CTA to send a brief, key figures strip.
- **Featured studios** (from public data) using editorial cards; with one or two studios the grid adapts gracefully. When the directory is empty, an editorial onboarding panel explains that the first studios are being onboarded, links to client signup, and offers the **Connect on WhatsApp** mediator CTA.
- **Design Styles** section: six interactive style tabs (Minimalist, Modern Indian, Luxury, Brutalist, Sustainable, Traditional) with photographic panel, blurb, three notes and a CTA linking to `/designers?style=<style>`; hover/click changes selection; panel image and caption animate with the shared editorial ease.
- The Vastu & Form Standard (process / principles), featured projects, client notes/reviews (**Guest book section is hidden until published reviews exist**), closing inquiry CTA (mediator variant for signed-in mediators, WhatsApp CTA for others), newsletter signup with email validation and confirmation feedback.
- Motion: staggered reveals, subtle parallax/zoom on hero imagery, animated CTA underlines.

### 5.2 Directory (`/designers`)

Purpose: find the right studio by intent.

- Search across studio name, principal designer, specialisation and city.
- Filters: City (6), Budget band (under ₹40 L, ₹40–75 L, ₹75 L+), Experience (5+/10+/15+ years), Design style tabs (All + 6).
- Sort: Highest rated, Most popular, Most experienced, Most accessible (lowest starting budget).
- All filter/sort state is reflected in the URL query string so filtered views are shareable and survive refresh/back; a live results count and removable active-filter summary update as filters change.
- Cards show cover image with hover zoom, monogram/rank index, credential badges (COA Registered only when verified; pending credentials are not shown as registered), studio + principal, city, years in practice, rating from reviews, starting budget and specialisations; "Save studio" for signed-in clients.
- Empty states: no studios listed shows a designed panel inviting the visitor to become the first mediator via WhatsApp; a filtered empty result offers a clear action to reset all filters.
- A "For mediators" band links to the WhatsApp mediator request.
- Result transitions use `layout`-animated grid cards.

### 5.3 Designer / Mediator Profile (`/designers/:designerId`)

Purpose: the studio's lookbook, credentials and conversation starter.

- Editorial hero: studio name, tagline, principal, city, years in practice, rating summary, credential badges, cover image; CTAs: **Start a Project Brief** (links to `/inquiry?designer=<id>`), **Save studio** (clients) / sign-in prompt (anonymous). Non-client roles see an explanatory note that only client accounts can send project briefs.
- About / practice story, expertise, specialisations, services, awards and recognition, typical budget range, team size / founded.
- **Portfolio** (`#portfolio`): published projects only, shown as editorial case-file cards with category, style, year, location, area and material palette; **Open case file** opens a lightbox modal with image gallery (cover + up to four gallery images, previous/next controls), facts, description, materials and links to the next/previous project. Includes the client's review and a report entry point on project/review. An onboarding mediator with no published projects sees a designed empty-portfolio state.
- **Guest book / Reviews** (`#reviews`): average rating, review count, star distribution histogram and published reviews (rating, headline, body, project reference, date, reviewer); shows a "New" state when there are no reviews. Signed-in clients get an inline **review editor**: 1–5 star picker, project select, headline (4–80 chars), review text (20–1,200 chars); submitting creates or updates the client's single review for that studio. Anonymous users are invited to sign in.
- **Report this profile** opens the report modal (see §5.8).
- Invalid `:designerId` shows a clean not-found state with a link back to the directory.

### 5.4 Auth (`/auth`)

Purpose: secure entry for clients, and a clear path for mediators via WhatsApp.

- Two modes: **Sign in** / **Create account** (shared `layoutId` indicator). There is **no role dropdown, role tab or account-type option** anywhere on the page.
- Sign in: email, password (show/hide toggle), submit; incorrect credentials show one generic "Email or password is incorrect." error; suspended accounts are blocked with a clear message. `login()` takes only email and password — the account's stored role determines the destination.
- Create account: full name, email, mobile number, base city, password, confirm password. Every successful registration is assigned **`role: 'client'`** internally, regardless of anything else in the payload. There are no studio-name, invite-code or mediator signup fields.
- Validation on blur/submit with field-level alerts: name letters only 2–60 chars; valid email; Indian mobile (`+91` optional, spaces/hyphens tolerated); password 8–72 with upper, lower, number and symbol; confirmation match; city required.
- Live password-strength meter (Too weak / Weak / Fair / Good / Strong) with checklist.
- Email uniqueness is enforced; other accounts with the same email are rejected.
- **No demo accounts:** all "Try Demo Account" buttons, quick-login pills, sample credentials and evaluator cards have been removed from the Login and Signup UI. The admin password is never displayed anywhere in the portal.
- **Mediator WhatsApp CTA** directly below the form: a neatly styled editorial card with the exact text **"Wanna sign in as a Mediator and sell properties?"**, a `MessageCircle` icon and the action **"Connect on WhatsApp"**, linking to:
  `https://wa.me/919817991934?text=Hi%2C%20I%20want%20to%20join%20as%20a%20Mediator%20and%20list%20properties%20on%20your%20portal.`
  with `target="_blank" rel="noopener noreferrer"`. The copy explains that WhatsApp requests are verified and the account is upgraded by the admin.
- After sign-in, redirect to a safe `redirect` query param if present, else `ROLE_HOME[role]`. Signed-in visitors to `/auth` are redirected away.
- A context notice explains why the visitor was sent to `/auth` when `reason=auth`.

### 5.5 Project Brief / Inquiry (`/inquiry`)

Purpose: capture a complete, actionable brief for one studio.

- If no valid `?designer=` is supplied, **Step 01 · Choose a studio** lists all studios (city, expertise, studio, principal) and asks the client to pick one; picking sets `?designer=<id>`. When no studios exist yet, the picker shows "No studios are listed yet." with a link back to the directory instead of an empty grid.
- **Step 02 · The brief** is a two-column layout: form on the left, sticky studio summary on the right with cover image, studio name, principal, city, typical budget range and explanation of what happens next; a "Change studio" action returns to step 01.
- Fields: project type (8 options), project city/locality (prefilled with account city, editable), approximate area in sq.ft., budget in ₹ Lakhs, expected start timeline (5 options), requirements (30–1,200 chars), full name, email, mobile (contact fields prefilled from the account).
- Studio context is shown in the summary so the client understands which practice receives the brief; budget guidance references the studio's typical range.
- Validation (`validateBriefPayload`): designer required; project type; area 100–10,00,000 sq.ft.; budget ₹1–5,000 Lakhs; timeline; city ≥2 chars; requirements ≥30 chars; name format; email; Indian mobile. Errors are field-level and announced; a summary alert appears for the form.
- On success: `addInquiry` creates the record with sanitised values, an initial client message and timeline entry, and the client is redirected to `/client-dashboard?inquiry=<newId>` with a confirmation toast.
- Submitting is rejected for suspended clients and non-client roles.

### 5.6 Client Dashboard (`/client-dashboard`)

- Greeting hero with primary CTAs (Browse studios, New project brief) and four stats: Open briefs, In conversation, Accepted for discussion, Saved studios (with review count).
- Tabs with animated shared indicator and live counts: **Project briefs**, **Saved studios**, **My reviews**.
- *Project briefs*:
  - Status filter chips (All, Pending, Responded, Accepted, Closed) with counts and shared `layoutId` active fill.
  - Master list sorted by latest activity; each row shows studio cover thumbnail, status dot, relative last activity, studio name, project type and budget.
  - Detail panel: dark studio header with status badge, sent date, studio name/principal/city, View studio link, Close inquiry; 4-step status timeline (Pending → Responded → Accepted → Closed) with description; facts grid (project type, location, area, budget); timeline start, contact number; the brief; **The conversation** (chronological messages with sender labels, timestamps, composer to send a reply as the client); status history entries with actor, note and timestamp.
  - Closing: confirmation dialog; client may only transition an inquiry to `Closed` (archived). Closed threads are read-only for both sides.
  - Deep link `?inquiry=<id>` selects that brief (defaults to the most recently updated).
- *Saved studios*: grid of DesignerCard for the account's saved studios with empty state and link to the directory.
- *My reviews*: list of the client's published reviews with studio, rating, project reference, body, and an "Edit on studio page" link to `/designers/<id>#reviews`.

### 5.7 Mediator Dashboard (`/designer-dashboard`)

Accessible only to accounts upgraded to role `mediator`. Upgraded accounts immediately receive a valid default studio profile (`<FirstName> & Co.`, monogram, city, default cover image, `coaReg: 'Verification pending'`, default specialisations/styles/budget) linked through `designerId`, so every panel works on first sign-in.

- Hero: studio name, city eyebrow, rating summary, signed-in principal; CTAs View public profile and **Add project**; four stats: Published projects (of total in portfolio manager), Open inquiries (with pending-awaiting-first-reply note), Accepted for discussion, Client rating.
- Tabs: **Client inquiries** (count), **Portfolio** (count), **Studio profile**.
- *Client inquiries*:
  - Status filter chips with counts; master list sorted by latest activity; detail panel with dark header (status badge, received date, client name, email · phone) and contextual actions: **Mark responded** (Pending → Responded), **Accept project** (Pending/Responded → Accepted), **Close** (any non-closed → Closed, with confirmation dialog).
  - Sending a message from the mediator's composer calls `sendInquiryMessage` (viewer role `'designer'` on the studio side of the thread); if the inquiry was Pending it automatically moves to Responded with a history entry and the toast explains this.
  - Facts grid, timeline, brief, conversation, status history and status timeline identical in structure to the client view.
  - Client identity is visible to the mediator for the active brief (name, email, phone, city) so they can respond.
- *Portfolio*:
  - Header with count and Add project; list of every project owned by the studio regardless of status, sorted featured first then newest. Each row shows cover, featured ribbon, category/style/year, title, location · area, status badge (Published / Flagged for review / Hidden) with explanation text, description excerpt, material chips, **View on profile** and **Remove**.
  - **Add project modal**: title (3–80), category (8), design style (6), location (≥2), area 100–10,00,000, year 1980–current+1, case-file description (60–1,200), cover image URL (HTTPS only, with live preview), material palette (1–8 comma-separated items, each ≥2 chars), optional gallery (up to 4 lines, each HTTPS image URL). Context-aware validation in `addProject` attaches field errors; successful publish shows a toast and the project goes live on the public profile immediately.
  - **Remove**: confirmation dialog; project is deleted from the datastore and public profile.
- *Studio profile*: complete editor for the public page — identity (studio, principal, monogram 1–2 letters, primary expertise, tagline, bio), practice & credentials (city, state, founded, team size, years in practice 0–60, studio phone, COA registration, IIID membership), work & positioning (specialisations up to 6, design styles up to 6, typical budget min/max in ₹ Lakhs, services one per line up to 8, awards one per line up to 6), cover photograph URL with sticky live preview. Save validates through `updateDesignerProfile` (name/studio/tagline/bio/city/state/phone/COA/IIID/experience/budget/min/max/image URL/lengths), shows the saved timestamp confirmation with the name of the public page, or the error message; Discard resets to the stored profile. Saving the untouched default profile also succeeds and records `updatedAt`.

### 5.8 Modals shared across pages

- **ReportModal** ("Report an issue"): shows what is being reported (studio, project or review), reason select (Misleading information, Inappropriate content, Suspected spam, Copyright concern, Unresponsive studio, Other), details textarea (10–600 chars). Requires sign-in. On submit creates an `open` report and switches the modal to a "Report received" confirmation state. Anonymous clicks redirect to sign-in.
- **ConfirmDialog**: accessible modal with title, description, cancel and confirm actions, danger/primary tone, Escape and backdrop close, used for closing inquiries, removing projects, suspending/reactivating/deleting accounts and upgrading a client to mediator.
- **Case-file lightbox**: see Designer Profile.
- **ProjectFormModal** and **Report resolution modal**: see dashboards / admin.

### 5.9 Admin Panel (`/admin`)

- Hero: "The moderation desk." with description, signed-in admin card (name, email, Administrator badge). Every admin mutation re-validates that the actor is an active admin.
- **KPI strip**: five cards (see §3) plus pipeline/city charts and open report preview in Overview. The first KPI is labelled **Registered mediators**.
- Tabs: **Overview**, **Users**, **Portfolios**, **Reports** (badge = open reports), **Activity log**.
- *Overview*: inquiry pipeline bars with counts and percentages; converted briefs, average rating, suspended accounts; studios by city; moderation queue of open reports with inline Resolve/Dismiss; recent activity.
- *Users*: search (name, email, city, phone) and role filter (`client`, `mediator`, `admin`); table with account (initials avatar, name, "You" marker, email, studio if mediator), role badge, city, status badge (Active/Suspended), joined date, actions. Each active **client** row shows an **Upgrade** action: confirmation dialog explains that the user will get a public studio profile (`<FirstName> & Co.`) and a mediator desk while keeping their client account and history, and that it should be confirmed only after the WhatsApp request is verified. On confirm, `adminUpgradeToMediator(userId)` changes the role, creates the linked studio profile, logs the activity and shows a toast. Suspend → confirm; Reactivate → confirm; Delete → confirm with cascade explanation. The signed-in admin's own row shows "Manage from another admin" instead of actions. Suspended accounts are blocked at sign-in and their session is invalidated.
- *Portfolios*: search across title, studio, location, style, category; status filter (All / Published / Flagged / Hidden); each project shows cover, studio + city, title, facts, status badge, state explanation and Publish / Flag / Hide buttons (current state disabled) plus View link. Public directory and profiles only show `published`.
- *Reports*: filter chips All / Open / Resolved / Dismissed with counts; each report card shows status badge, target type, reported date + relative time, target label, reason, reporter, details, View item link, and for open reports Dismiss / Resolve buttons. Resolve/Dismiss opens a modal requiring a resolution note of 5–300 characters; previewing the short-note error is inline. Completed reports show outcome, note, resolving admin and timestamp.
- *Activity log*: append-only list (newest first, latest 60 shown with count note) of every significant event: registrations, sign-ins, mediator upgrades, inquiries, messages, status changes, project publishes/removals, profile edits, reviews, reports, moderation actions, account status changes and deletions. Each row shows action, actor, target type, target label and timestamp.

### 5.10 NotFound (`*`)

Editorial 404: large "404" with italic clay zero, "This page has been redrawn." headline, explanatory copy, image panel on desktop, actions back to the cover (`/`), Browse studios (`/designers`), role dashboard or sign-in, and Start a project brief.

---

## 6. End-to-end user flows

### 6.1 Client — discovery to brief
1. Visit `/` or `/designers`; filter by city/style/budget; open a studio profile; browse a case file; save a studio (prompted to sign in if anonymous).
2. On the profile choose **Start a Project Brief** → `/inquiry?designer=<id>` (client role required; anonymous users return to `/auth?redirect=/inquiry?designer=…`).
3. Confirm studio in step 01 (or change it), complete step 02; validation errors are resolved inline; submit.
4. Brief appears as `Pending` in `/client-dashboard?inquiry=<id>` with a confirmation toast and a status-history entry.

### 6.2 Mediator — inquiry to accepted project
1. Sign in as a mediator (a client upgraded by the admin over WhatsApp); the dashboard lists new briefs by newest activity.
2. Open the brief, read requirements and client details, reply; on a Pending inquiry the status becomes `Responded` with a history entry.
3. Choose **Accept project** once ready to take the work forward (`Responded`/`Pending` → `Accepted`); or **Close** to archive.
4. Accept contributes to the Admin conversion KPI.

### 6.3 Mediator — portfolio and profile management
1. Mediator Dashboard → Portfolio → Add project. Enter case-file details; invalid fields are rejected with specific messages (including HTTPS-only image URLs and minimum description length).
2. Publish → project appears immediately on the public studio profile and in project counts/KPIs.
3. Edit Studio profile → Save → public page updates; saved timestamp shown. Upgraded mediators start with a pending-verification credential and default copy they can replace.
4. If a project is later flagged or hidden by an admin, it remains visible here with its status badge and explanation, and disappears from public pages.

### 6.4 Client — review and report
1. Signed-in client visits `/designers/<id>#reviews`, rates 1–5, adds project, headline and review; validation errors shown inline; saving creates or updates the single review for that studio and recalculates the studio's average rating and histogram.
2. Any signed-in user can use **Report this profile** (or project/review report entry points) to submit a report; anonymous users are asked to sign in.
3. The new report appears as Open in Admin → Reports and in the Overview moderation queue.

### 6.5 Admin — moderation and account management
1. Sign in with the single seeded Supabase Auth administrator (`admin@vastuform.in`; no demo card, no admin registration, no invite code).
2. Review KPIs and queue; open Reports → Resolve/Dismiss requires a note (≥5 chars) → report moves to history with outcome details; the activity log records it.
3. Portfolios → Flag a project: it leaves public pages, stays in the mediator's portfolio manager with a "Flagged for review" badge, and the overview KPI shows the flagged count. Publish restores it.
4. Users → **Upgrade** on an active client: after confirmation the account becomes a mediator, a default studio profile is created and linked, and the public directory/profile immediately list the new studio. Verify the WhatsApp request before confirming.
5. Users → Suspend a client: status becomes Suspended, that account cannot sign in and any stored session is rejected on next load; Reactivate restores access. Delete permanently cascades records after confirmation. Self-actions are blocked.

### 6.6 Auth and session lifecycle
1. A visitor creates a client account (no role choice) or signs in through Supabase Auth (`signUp` / `signInWithPassword`); the `handle_new_user` trigger creates the `public.users` profile with role `client` and ignores role fields in signup metadata. The account's stored role decides the landing page.
2. On app load, `supabase.auth.getSession()` restores the session and the profile is fetched; a missing or suspended profile signs the account out. Sign-in is blocked with an explanatory error for suspended accounts. The snapshot is then hydrated from all tables under RLS and Realtime subscriptions start.
3. Sign out calls `supabase.auth.signOut()` and returns to the public site; protected URLs bounce to `/auth` with a safe return path. Realtime updates and a profile re-fetch sign out accounts that are suspended or deleted while online.
4. To become a mediator, a signed-in client (or visitor) uses the WhatsApp CTA below the auth form; the admin verifies the request and upgrades the account from `/admin` (writes `listings` + `users.role/designer_id`; the mediator's open tab updates live).

---

## 7. Roles and permissions matrix

| Capability | Visitor | Client | Mediator | Admin |
| --- | --- | --- | --- | --- |
| Browse home, directory, studio profiles | ✓ | ✓ | ✓ | ✓ |
| Sign up on `/auth` (always creates a `client`) | ✓ | — | — | — |
| Request mediator access via WhatsApp CTA | ✓ | ✓ | — | — |
| Save / unsave studio | — | ✓ | — | — |
| Submit project brief | — | ✓ | — | — |
| Reply to own inquiry thread | — | ✓ | ✓ (own studio) | — |
| Advance inquiry status | — | Close only | Responded, Accepted, Closed (own) | — |
| Write / update review | — | ✓ (one per studio) | — | — |
| Report studio / project / review | — | ✓ (any signed-in role) | ✓ | ✓ |
| Manage own portfolio & profile | — | — | ✓ | — |
| Admin panel, users, upgrade client → mediator, portfolio status, report resolution, activity log | — | — | — | ✓ |

Enforcement: route-level `ProtectedRoute` + per-action role checks inside `AppContext` (defence in depth, not just hidden UI). Registration cannot influence its assigned role; login does not accept a role parameter.

---

## 8. Data model

Persisted in Supabase project `vastu-and-form-portal` (ref `qmlpeeksiqoescuydhjh`) as eight snake_case tables defined in `supabase/schema.sql`: `users`, `listings`, `projects`, `reviews`, `inquiries`, `reports`, `activity_logs`, `site_visits`. `client/src/lib/supabaseMappers.js` converts rows to the camelCase shape the UI consumes. Authentication sessions are managed by Supabase Auth (no app-managed session store). Legacy `localStorage` keys (`vf_db_v1`, `vf_session_v1`) are cleared on boot; `seed.js` remains only as a LocalStorage fallback exercised by unit tests.

### 8.1 Entities

**User** — `public.users` keyed by `id` (= `auth.users.id`, uuid): `name`, `email`, `phone`, `role` (`client|mediator|admin`), `city`, `created_at`, `status` (`active|suspended`), `saved_designers[]` (text[]), optional `designer_id` (text, for mediators), `last_login_at`. Passwords live only in Supabase Auth (`auth.users`), never in `public.users`.

**Designer (studio profile)** — `id`, `userId`, `name`, `studio`, `monogram`, `tagline`, `expertise`, `specializations[]`, `bio`, `city`, `state`, `experience` (years), `budgetMin`, `budgetMax` (₹ Lakhs), `styles[]`, `coverImage`, `founded`, `teamSize`, `coaReg`, `iiidId`, `phone`, `email`, `awards[]`, `services[]`, `featured`, `createdAt`, `updatedAt`. Field names keep the `designer` prefix for continuity with projects, reviews and inquiries; the public UI calls these studios/mediators. Message `senderRole` remains `client` or `designer` internally for the studio side of a thread, while the account role is `mediator`.

**Project** — `id`, `designerId`, `title`, `category`, `style`, `location`, `area` (sq.ft.), `year`, `description`, `image`, `materials[]`, `gallery[]`, `status` (`published|flagged|hidden`), `featured`, `createdAt`, `updatedAt`.

**Review** — `id`, `designerId`, `clientId`, `clientName`, `projectTitle`, `title` (headline), `rating` (1–5), `body`, `createdAt`, `updatedAt`; upsert key `(clientId, designerId)`.

**Inquiry** — `id`, `designerId`, `clientId`, `clientName`, `clientEmail`, `clientPhone`, `projectType`, `city`, `area`, `budget` (₹ Lakhs), `timeline`, `requirements`, `status` (`Pending|Responded|Accepted|Closed`), `messages[]` (`id`, `senderId`, `senderRole`, `senderName`, `body`, `at`), `timelineHistory[]` (`status`, `by`, `note`, `at`), `createdAt`, `updatedAt`.

**Report** — `id`, `targetType` (`designer|project|review`), `targetId`, `targetLabel`, `reason`, `details`, `reporterId`, `reporterName`, `status` (`open|resolved|dismissed`), `createdAt`, `resolvedAt`, `resolvedBy`, `resolutionNote`.

**ActivityLog** — `id`, `action`, `actor_id` (uuid, nullable for system entries), `actorName`, `targetType`, `targetId`, `targetLabel`, `createdAt`.

**SiteVisit** — `id` (uuid), `path`, optional `user_id`, `visitor_id` (browser-local random id), `created_at`. Inserted on route changes (anonymous allowed); select restricted to admins and surfaced as the Overview "Site visits" KPI.

### 8.2 State transitions

**Inquiry status** (`updateInquiryStatus`):

| From | Allowed next | Notes |
| --- | --- | --- |
| Pending | Responded, Accepted, Closed | Mediator can move directly to Accepted; a mediator reply auto-moves Pending → Responded |
| Responded | Accepted, Closed | |
| Accepted | Closed | |
| Closed | — | Read-only for both sides; replies rejected |

Clients may only set `Closed`. Transitions require an explicit note (default notes supplied by UI; sanitised to 240 chars) and append a history entry with actor name and timestamp. Messages on a Closed inquiry are rejected.

**Project status** (admin `adminSetProjectStatus`): any of `published`, `flagged`, `hidden` → any other. Only `published` is returned by public views.

**Report status** (admin `adminResolveReport`): `open` → `resolved` or `dismissed`, requiring a note 5–300 chars; records resolver and timestamp. Resolved/dismissed reports are terminal.

**Account role** (admin `adminUpgradeToMediator`): active `client` → `mediator`. Validates the actor is an active admin and the target is an active client without an existing mediator profile; creates a default studio profile linked through `designerId`, retains credentials/history, and writes an activity log entry. Throws on invalid targets. Mediators are not downgraded from the UI.

**Account status** (admin `adminSetUserStatus`): `active` ↔ `suspended`. Deleting an account (`adminDeleteUser`) removes the user and cascades: studio profile + projects + reviews for that studio + inquiries for that studio; client inquiries, reviews and reports; admin cannot delete/suspend self and the last admin cannot be removed.

### 8.3 Persistence, realtime and RLS

- `client/src/lib/supabaseClient.js` creates the browser client from `import.meta.env.VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (anon public key only; the `service_role` key is never used or committed). If the variables are missing the app starts with an empty, read-only portal and auth returns "backend is not configured".
- On boot `AppContext` restores the Supabase Auth session, validates the profile (signing out suspended/missing accounts), loads a snapshot of all tables under RLS, and subscribes to `postgres_changes` on all eight tables; change events trigger a debounced snapshot refresh. The channel resubscribes after sign-in/sign-out so authenticated users receive the rows their policies permit. `fetchSnapshot()` tolerates RLS-filtered empty results (e.g. anonymous visitors see no `users` rows).
- Writes go through `AppContext` actions that validate and sanitise input in the browser, then issue Supabase inserts/updates/deletes (awaiting them and surfacing errors), append an `activity_logs` row where appropriate, and refresh the snapshot. Row Level Security enforces ownership and role rules independently of the client.
- Registration uses `supabase.auth.signUp` with `{ name, phone, city }` metadata (never role); trigger `handle_new_user` creates the `client` profile. Sign-in uses `signInWithPassword`, then reads the profile and updates `last_login_at`. Admin hard-delete calls the `admin_delete_user(target_id)` SECURITY DEFINER RPC, which verifies `is_admin()` and removes the Auth user so all related rows cascade.
- Unit tests still exercise the LocalStorage fallback (`seed.js`, `DB_VERSION = 2`, `security.js` hashing/session helpers) without requiring a network connection; production mode (Supabase env present) never reads the local database.

---

## 9. Validation rules (field reference)

| Field | Rule | Error message (summary) |
| --- | --- | --- |
| Email | `^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$`, ≤120 chars, sanitised to `[a-z0-9@._+-]` | Enter a valid email address. |
| Password | 8–72 chars, upper + lower, digit, special char | Use at least 8 characters. / Include … |
| Confirm password | Must equal password | Passwords do not match. |
| Name | `^[A-Za-z][A-Za-z .'-]{1,59}$` | Enter your full name using letters only (2–60 characters). |
| Indian mobile | `^(?:\+91[\s-]?)?[6-9](?:[\s-]?\d){9}$` | Enter a valid 10-digit Indian mobile number. |
| City (auth/brief) | Auth: one of six cities; brief: free text ≥2 chars | Choose your city. / Enter the project city. |
| Studio name (mediator profile) | 2–80 chars | Enter your studio or practice name (2–80 characters). |
| Tagline | ≥10, ≤140 chars | (field validation) |
| Bio | 60–1,500 chars | (field validation) |
| Experience | 0–60 years | (field validation) |
| Monogram | 1–2 letters, uppercased | (field validation) |
| Budget range | Both finite, min ≥1, max ≤5000, min ≤ max | Minimum budget must be at least ₹1 Lakh. / … |
| Image URLs (cover, project, gallery) | Absolute `https://`, real hostname (not localhost or raw IPv4), ≤600 chars | Enter a valid https:// image URL. |
| Case file description | 60–1,200 chars | Write at least 60 characters … |
| Materials | 1–8 items, each ≥2 chars; gallery ≤4 URLs | List at least one material or finish. |
| Project title | 3–80 chars | Project title must be at least 3 characters. |
| Project area | 100–10,00,000 sq.ft. | Area must be between 100 and 10,00,000 sq.ft. |
| Project year | Integer, 1980 … current year + 1 | Year must be between 1980 and … |
| Brief area / budget | Area 100–10,00,000; budget ₹1–5,000 Lakhs | Enter a budget between ₹1 Lakh and ₹5,000 Lakhs. |
| Brief requirements | 30–1,200 chars | Describe your requirements in at least 30 characters. |
| Review headline / body | 4–80 chars / 20–1,200 chars; rating 1–5 | Title must be 4–80 characters. / Share at least 20 characters … |
| Report reason / details | One of six reasons / 10–600 chars | Describe the issue in at least 10 characters. |
| Report resolution note | 5–300 chars | Add a short note explaining the outcome (at least 5 characters). |
| Message body | Non-empty, sanitised, capped | (composer validation) |

Sanitisation: all text and multiline values pass through `sanitizeText`/`sanitizeMultiline` in `lib/security.js`; emails through `sanitizeEmail`; phones through `sanitizePhone`.

---

## 10. Security requirements

1. **Password storage:** handled by Supabase Auth (bcrypt server-side). Passwords never reach `public.users`, app storage or activity logs, and are never logged. The single seeded admin (`admin@vastuform.in`) is a confirmed Supabase Auth user; its password is **never rendered anywhere in the UI**, and there is no demo-account credential list in the bundle. (The LocalStorage fallback used only by unit tests still uses salted SHA-256.)
2. **Sessions:** managed by Supabase Auth (`persistSession`, automatic token refresh); the app validates the session's `public.users` profile on boot and signs out missing or suspended accounts. Sign-out clears the Supabase session.
3. **RBAC:** private routes wrapped in `ProtectedRoute roles=[…]`; every admin/mediator/client mutation re-checks the acting user's role and resource ownership in `AppContext` before mutating; **Row Level Security policies in Postgres enforce the same rules** (own-or-admin users, owner-or-admin listings/projects, inquiry participants, client inserts only for self, admin-only moderation/activity visibility/admin delete). Trigger `guard_user_privileges` blocks non-admin changes to `role`, `status` or `designer_id`; `public.is_admin()` requires `role = 'admin' and status = 'active'`.
4. **Registration hardening:** `register()` sends only `{ name, phone, city }` metadata to `supabase.auth.signUp` (any caller-supplied `role`, `studio` or `inviteCode` is ignored); trigger `handle_new_user` always inserts `role: 'client', status: 'active'`. `login({ email, password })` uses `signInWithPassword` and accepts no role. There is no admin signup path and no invite code.
5. **XSS prevention:** no `dangerouslySetInnerHTML` anywhere; React text rendering only; sanitisation strips tags (including nested-tag reassembly attempts), script-bearing URL schemes and inline event handlers; image `src` restricted to validated https URLs and rendered via `<img>`; gallery text never inserted as HTML.
6. **Open redirect prevention:** `safeRedirect` only permits same-origin absolute paths not starting with `/auth` and containing no scheme or backslash.
7. **Input integrity:** field-level validation both in forms (before submit, for UX) and in context actions (authoritative); numeric fields checked for finiteness and bounds; enums restricted to allowed lists.
8. **Authorization-aware data exposure:** public pages only read `published` projects; session state never leaks credentials; admin table never displays password material.
9. **Safe dependencies / headers:** no external scripts beyond Google Fonts CSS and Unsplash image hosts; no analytics or trackers.
10. **Key hygiene:** only the Project URL and anon public key are shipped to the browser (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). The `service_role` key is never embedded, committed or added to Vercel; admin hard-delete uses the `admin_delete_user(target_id)` SECURITY DEFINER RPC which verifies `is_admin()` and blocks self-deletion.
11. **Deployment hardening (for production):** HTTPS and security headers, Supabase Auth redirect allow-list and rate limits, rotate the default admin password, CSP (`img-src` self + `images.unsplash.com`, `connect-src` self + the Supabase project URL), and review the public-insert policy on `site_visits`.

---

## 11. Design system and motion

### 11.1 Visual language

- Editorial annual / architecture magazine aesthetic; warm, paper-like surfaces; generous whitespace; asymmetric 12-column grids; sharp corners throughout (no rounded cards); hairline rules as separators.
- Palette: alabaster/stone `#F5F3EF` and paper `#FBF9F5`, ink `#18181B` (+ soft `#34343A`, muted `#6B6862`), terracotta clay `#A65E46` (+ deep `#874633`, light `#C9856C`, wash `#EFE3DC`), bronze `#B45309`, hairline `#E5E0D8`, forest `#33413A` for positive/verified accents. No purple/indigo gradients, no generic SaaS cards.
- Typography: Cormorant Garamond for display (weights 300–700, italic used for clay accent words), Plus Jakarta Sans for UI and body. Eyebrows are 9–11px uppercase with 0.22em tracking; numbered section markers use italic display numerals.
- Tone of voice: considered, specific, Indian context (cities, COA/IIID, ₹ Lakhs, karigars, material palettes); zero lorem ipsum or placeholder copy.
- Imagery: verified Unsplash architectural photographs (direct `images.unsplash.com/photo-…` URLs); hover zoom on cards; dark gradient overlays for legible overlays; `SmartImage` local SVG fallback on failure.
- Components: buttons (primary ink, outline, clay, light-on-dark, small variants), fields with uppercase labels, error/hint styles, chips, badges with status dots, editorial tables, tabs, empty states, modals, confirm dialog, toasts.

### 11.2 Motion

- Shared ease `[0.22, 1, 0.36, 1]` (`EASE_EDITORIAL`).
- `Reveal` / `RevealLine`: fade-and-rise scroll reveals with stagger for lists and grids; `viewport={{ once: true }}`.
- Page transitions: each route remounts a `motion.main` that fades and rises in (exit-phase transitions deliberately omitted for auth-redirect robustness).
- Shared-layout indicators: `layoutId` for dashboard tabs, status filter pills, auth mode tabs and view toggles.
- Interaction: underline grow on editorial links, image zoom on card hover, arrow nudges, animated pipeline/city bars, modal fade/scale, toast slide-in.
- Respects `prefers-reduced-motion` (CSS override disabling animations/transitions for users who request it).

### 11.3 Accessibility checklist

- Skip-to-content link; landmark elements (`header`, `nav`, `main#main-content`, `footer`); single `h1` per page with logical heading order.
- All form controls have `<label>`/`aria-label`; invalid fields use `aria-invalid` and errors use `role="alert"`; hint text linked by proximity.
- Dialog semantics (`role="dialog"`, `aria-modal`, labelled title, Escape and backdrop close, focus handling, body scroll lock).
- Tabs use `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`; toggle chips use `aria-pressed`; live regions announce toast and result counts.
- Visible focus-visible outlines; colour is never the only signal (status includes text labels and dots).

---

## 12. Seed data inventory

| Entity | Count | Notes |
| --- | --- | --- |
| Users | 1 | Single active administrator `admin@vastuform.in` (confirmed Supabase Auth user + `public.users` role `admin`). No seeded client, mediator or designer accounts; no demo logins. |
| Studios / designer profiles | 0 | Created when the admin upgrades a client to mediator; default profile uses `<FirstName> & Co.`, monogram, account city, default cover image, "Verification pending" COA and starter copy. |
| Projects | 0 | Published by mediators from the Portfolio tab; public pages show only `published`. |
| Reviews | 0 | Written by signed-in clients from a studio profile; Guest book hidden on Home until reviews exist. |
| Inquiries | 0 | Created by clients through `/inquiry`; flow verified end to end. |
| Reports | 0 | Created from ReportModal; resolved/dismissed by the admin. |
| Activity log | 1 | A single "initialised" system entry (`log-initial`) inserted by `supabase/schema.sql`. |
| Site visits | 0 initially | Populated as pages are visited; admins see the count on the Overview. |

To restore the pristine state, delete rows in the new Supabase project's Table Editor / SQL (targeting ref `qmlpeeksiqoescuydhjh` only), keeping the admin in `auth.users` and `public.users`. Legacy `vf_db_v1` / `vf_session_v1` keys are cleared from browsers automatically on boot. Unit tests still exercise the LocalStorage fallback seed (`DB_VERSION = 2`).

---

## 13. Non-functional requirements and deployment

- **Performance:** Vite production build with split chunks for React (~139 KB), motion (~122 KB), icons (~23 KB), router (~23 KB), vendor (~4 KB) and main app (~295 KB); CSS ~62 KB. Images lazy-loaded (`loading="lazy"`, `decoding="async"`) except priority hero images.
- **Responsive:** verified at compact desktop and designed mobile-first for 360 px and up; grids collapse 3→2→1 columns, dashboards master–detail stack, tables scroll horizontally, mobile nav is a full-screen overlay.
- **Browser support:** modern evergreen browsers with `fetch` and `localStorage` (used only for the visitor id and Supabase session storage).
- **Resilience:** remote image failures swap to a local SVG; unknown studio ids, missing query params, empty directories, RLS-filtered empty snapshots and deleted/suspended sessions are handled gracefully; failed syncs log a warning and keep the last snapshot.
- **Deployment target:** static Vite SPA. `vercel.json` sets install `npm --prefix client install`, build `npm --prefix client run build`, output `client/dist`, and rewrites non-asset routes to `/index.html`.
- **Deployment status:** **live at https://vastu-and-form.vercel.app** on Vercel project `vastu-and-form` (old portfolio project `unified-mentor-portfolio-review` untouched). Production sync requires the two Vercel environment variables `VITE_SUPABASE_URL` (`https://qmlpeeksiqoescuydhjh.supabase.co`) and `VITE_SUPABASE_ANON_KEY` (anon public key only) followed by a redeploy. Verify after redeploy: admin sign-in, client signup, admin upgrade → mediator desk, brief → reply → accept thread, and deep-link refresh on `/designers/<id>` and `/admin`.

---

## 14. Limitations and future roadmap

### Known limitations (by design for this build)
- Supabase Auth is configured with email confirmation disabled so client signup returns an active session immediately; there is no email verification or password-reset UI yet.
- The default administrator credentials (`admin@vastuform.in`) are documented for evaluation in the README; rotate the password before a real launch and never publish it.
- Mediator onboarding is manual by design: the request happens on WhatsApp and the admin performs the upgrade. There is no self-service mediator signup.
- Images are hotlinked from Unsplash; a production launch should use a licensed, self-hosted media library or upload pipeline.
- `site_visits` is an append-only page-view log; the Admin snapshot reads the latest 2,000 rows, and there is no retention/aggregation job yet.
- "Post-a-project" matching, messaging notifications/email, payments, and real document uploads are out of scope.

### Roadmap
1. **Backend enhancements:** move avatar/media uploads to Supabase Storage; add password reset and email verification flows; scheduled cleanup/aggregation for `site_visits`; optional Edge Functions for notifications.
2. **Media:** authenticated uploads to object storage/CDN with image validation and responsive transforms; project gallery ordering.
3. **Communication:** email/in-app notifications for new briefs, replies and status changes; read receipts; optional WhatsApp Business API integration for mediator requests and verification states.
4. **Discovery enhancements:** saved searches, map view, more Indian cities, verified credentials workflow.
5. **Trust & safety:** structured report workflow with statuses beyond open/resolved/dismissed, reviewer notes audit, appeals.
6. **Admin analytics:** time-series trends, review moderation queue, featured-studio curation.
7. **Quality:** Playwright end-to-end tests across the three roles in CI, accessibility audit (axe), Lighthouse budgets.
8. **Deployment:** production redeploy after Vercel env vars are set; add custom domain, CSP, monitoring and uptime alerts.

---

## 15. Acceptance checklist

| Requirement | Evidence | Status |
| --- | --- | --- |
| 6–8 interconnected pages | 8 pages + 404; routes in `App.jsx`; cross-links throughout | ✓ |
| Working portfolio display and inquiry flow | Public portfolio with case-file lightbox and onboarding empty state; 2-step brief → dashboard thread → mediator reply/accept/close | ✓ verified in browser |
| Realistic portfolio examples | Editorial Indian architecture/interior design presentation, six cities, COA/IIID credentials, ₹ Lakh budgets, Unsplash photography; clean seed per latest auth requirements, portfolio populated by upgraded mediators | ✓ |
| Validation and secure authentication | Field validators, Supabase Auth sessions, sanitisation, RBAC in app + RLS in Postgres, privilege-guard triggers, safe redirects, client-only signup, 24 unit tests | ✓ |
| Client-only signup, no demo accounts, single seeded admin | `Auth.jsx` has no role picker/demo UI; `register()` sends no role and trigger `handle_new_user` forces `role: 'client'`; single admin `admin@vastuform.in`; verified in browser and DB | ✓ |
| Mediator WhatsApp CTA and admin upgrade flow | Exact CTA copy/link/attributes below auth form; Admin → Users → Upgrade creates studio profile and links `designer_id`; verified live against Supabase | ✓ |
| Real-time multi-device data | Supabase Realtime publication on all 8 tables + debounced snapshot refresh; tables readable/writable via RLS; verified across role sessions | ✓ |
| Fully tested | `npm test` 24/24 pass; `npm run build` succeeds; manual browser QA across all roles against Supabase (signup, profile/project, brief/reply/accept, review, report, suspend, delete, cleanup) | ✓ |
| Portal KPIs | 5 KPI cards + Site visits KPI, live from Supabase | ✓ |
| PRD document | This document (`docs/PRD.md`) | ✓ |
| Live deployed link | https://vastu-and-form.vercel.app (Vercel `vastu-and-form`); production Supabase sync pending user adding env vars + redeploy | Pending env vars |
