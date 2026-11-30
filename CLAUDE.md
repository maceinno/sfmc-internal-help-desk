# SFMC Internal Help Desk

## Overview
Internal help desk portal replacing Zendesk for SFMC Home Lending. Built with Next.js 15 (App Router).

## Tech Stack
- Framework: Next.js 15 (App Router) with TypeScript
- Database: Supabase (PostgreSQL + RLS + Realtime + Storage)
- Auth: Clerk (email/password, SSO-ready)
- Hosting: Vercel
- State: TanStack Query (server) + Zustand (client UI)
- Forms: React Hook Form + Zod
- UI: shadcn/ui + Tailwind CSS v4 + Lucide icons
- Charts: Recharts
- Testing: Vitest + Testing Library

## Project Structure
```
src/
  app/                    # Next.js App Router
    (auth)/               # Auth pages (sign-in, sign-up) via Clerk
    (portal)/             # Main app behind auth
      admin/              # Admin settings (branding, categories, canned-responses,
                          #   custom-fields, import, routing, schedules, sla, users, views)
      dashboard/          # Agent/admin dashboard with stats and SLA monitoring
      tickets/            # Ticket list, detail [id], and new ticket form
      my-tickets/         # Employee's own tickets
      cc-tickets/         # Tickets where user is CC'd
      branch/             # Branch-level ticket view
      region/             # Region-level ticket view
      reports/            # Reporting and analytics
    api/                  # API routes
      tickets/            # CRUD + [id]/reply, [id]/merge
      sla/check/          # SLA breach check (Vercel Cron, every 5 min)
      upload/             # File upload to Supabase Storage
      import/             # Bulk import (tickets, users)
      users/ooo/          # Out-of-office status
      webhooks/clerk/     # Clerk webhook for user sync
  components/
    ui/                   # shadcn/ui primitives (button, card, dialog, table, etc.)
    layout/               # Sidebar, notification panel, realtime provider
    tickets/              # Ticket list, table, filters, badges
    ticket-detail/        # Message thread, reply composer, merge modal, attachments
    create-ticket/        # Ticket creation form + custom field renderer
    dashboard/            # Stats cards, SLA at-risk table
    shared/               # Canned response picker, file upload, user autocomplete
    admin/                # Admin config components (placeholder)
    reports/              # Report components (placeholder)
  hooks/                  # TanStack Query hooks for data fetching
    use-tickets.ts        # Ticket CRUD queries/mutations
    use-current-user.ts   # Current user profile + role
    use-users.ts          # User list queries
    use-notifications.ts  # Notification queries
    use-realtime-tickets.ts # Supabase Realtime subscription
    use-admin-config.ts   # Admin configuration queries
  lib/
    supabase/             # Supabase clients (client, server, admin)
    permissions/          # Role-based permission checks (policies.ts)
    sla/                  # SLA calculator, business hours, policy matcher
    routing/              # Auto-assignment rule engine
    db/                   # DB queries and mutations (placeholder dirs)
    clerk/                # Clerk utilities (placeholder)
    utils.ts              # Shared utility functions (cn, etc.)
  stores/                 # Zustand stores for client-side UI state
    ui-store.ts           # UI state (sidebar, modals)
    notification-store.ts # Notification state
  types/                  # TypeScript type definitions
    index.ts              # Shared types
    ticket.ts             # Ticket-related types
  data/                   # Static config / seed helpers
    ticket-config.ts      # Ticket configuration constants
  middleware.ts           # Clerk auth middleware with role-based route protection
supabase/
  migrations/
    001_initial_schema.sql  # 20 tables (tickets, users, categories, SLA, etc.)
    002_rls_policies.sql    # Row-level security policies
    003_seed_data.sql       # Seed data for development
tests/
  unit/                   # Unit tests
    sla/calculator.test.ts
    permissions/policies.test.ts
  integration/            # Integration tests (placeholder)
  e2e/                    # End-to-end tests (placeholder)
  setup.ts                # Test setup file
```

## Key Patterns
- Server Components for layouts/pages, Client Components for interactive UI
- Supabase RLS with Clerk JWTs for row-level security
- TanStack Query hooks in `src/hooks/` for all data fetching
- Zustand stores in `src/stores/` for UI-only state (sidebar, notifications)
- Permission checks via `src/lib/permissions/policies.ts`
- SLA calculations via `src/lib/sla/` (business hours, policy matching, breach detection)
- Auto-assignment via `src/lib/routing/rule-engine.ts`
- Clerk middleware in `src/middleware.ts` enforces role-based route access
- Three user roles: admin, agent, employee
- Route groups: `(auth)` for sign-in/up, `(portal)` for authenticated app

## Database
- 20 tables defined in `supabase/migrations/001_initial_schema.sql`
- RLS policies in `002_rls_policies.sql`
- Seed data in `003_seed_data.sql`
- Ticket IDs use T-XXXX format via PostgreSQL sequence

## Environment Variables
See `.env.local.example` for required variables:
- Clerk: publishable key, secret key, sign-in/sign-up URLs
- Supabase: URL, anon key, service role key
- Clerk webhook secret for user sync

## Running Locally
1. Copy `.env.local.example` to `.env.local` and fill in values
2. `npm install`
3. `npm run dev`

## Testing
- `npx vitest run` — run all tests
- Tests in `tests/unit/` and `tests/integration/`
- Vitest config: `vitest.config.mts`
- Component tests use jsdom, unit tests use node environment

## CI/CD
- GitHub Actions: `.github/workflows/ci.yml` (lint, type-check, test, build)
- Vercel auto-deploys from main branch
- Preview deploys on PRs
- SLA cron runs every 5 minutes via Vercel Cron (`vercel.json`)

## Useful Commands
- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npx tsc --noEmit` — type check
- `npx vitest run` — run tests

## Admin surfaces that hold MANY integrations — design standard

Products accumulate integrations (messaging, AI, credit, title, LOS, email,
property data). The admin screen that configures them is what reliably rots,
because each new one is added the cheapest way: append another section to the
page that already exists. One Mace client's integrations page reached **1808
lines and 14 stacked accordions with a search filter added just to cope with its
own length** — every commit locally reasonable, the result unusable.

Build it right the first time:

1. **Registry-driven, not layout surgery.** A new integration is a DATA entry
   (key, label, group, status, fields) rendered by a generic list + detail view.
   If adding one means writing JSX in a page component, the design is wrong.
2. **Group by PURPOSE behind tabs or a sub-nav** — Messaging · AI · Data
   providers · Email · Tooling · Logs · Compliance. Render only the active
   group, and keep it deep-linkable (`?section=…`) so links survive.
3. **Status at a glance** — configured / connected / error, visible WITHOUT
   expanding anything. "What is broken right now?" is the page's first job.
4. **One component file per section.** The page composes; it does not implement.
5. **Only integrations belong there.** Logs, consent/compliance registers, test
   benches and intake config get their own home.
6. **THE TRIGGER — restructure BEFORE adding.** Past ~8 sections or ~500 lines,
   the next integration does not get appended: restructure first, and say so
   plainly. The cost is small at 8 sections and brutal at 14.
7. **Never trade functionality for tidiness.** Every control that worked before
   works after; if something looks removable, ask.

Full rule: `mace-tech/.claude/rules/integration-admin-ui.md`.

### Applies GOING FORWARD — existing code is grandfathered

This standard governs **new** work. It is explicitly **not** a mandate to
refactor what already ships here.

- **Do NOT rewrite existing admin sections, integrations or pages to comply.**
  Working code that predates this standard stays as-is. Legacy smell is
  accepted debt, not a bug to fix on sight.
- **New** integrations, new admin sections and substantial rewrites of an
  existing section DO follow it.
- If you are extending a legacy area and the standard would force a large
  refactor, keep the change small and in the local style, then say once that
  the area is a candidate for restructuring. Do not restructure unasked.
- A restructure happens only when the operator asks for it, or when the
  section you were told to change is already past the trigger and adding to it
  would make things materially worse — in which case say so and get agreement
  BEFORE starting.

The point is to stop the next 1808-line page from forming, not to churn the
ones that already exist.

## This is no longer a small dataset — size every list for it

**MEASURED 2026-09-08** from a Jerry sandbox, by querying the preview Supabase
project (this is the same Supabase project production uses — only Clerk is
split per environment; per Mace 2026-09-28, see "Which database is that?")
directly with the service-role client (`node --env-file=.env.local`,
`@supabase/supabase-js`) and by timing/sizing the exact projection
`useTickets()` sends:

| Measure | Value |
| --- | --- |
| `tickets` rows | 4,189 |
| `messages` rows | 20,904 |
| `attachments` rows | 3,081 |
| `profiles` rows | 180 |
| `view_configs` rows (all enabled) | 66 |
| One `useTickets()` payload | **8.1 MB of JSON, ~1.4 s server time** |
| Of which: embedded `messages` | 4.09 MB |
| Of which: `description` | 1.07 MB |

Per Mace (2026-09-28) the preview and production apps share this one
Supabase project, so these are production volumes as of the date measured.

### What follows from that

1. **`useTickets()` is the heaviest thing the app does, and every portal
   screen calls it** — dashboard, reports, my-tickets, cc-tickets, branch,
   region, the tickets layout and ticket detail. It is one shared cache entry
   (all callers pass no filters), so treat it as an app-wide cost, not a
   per-page one. It is deliberately given a 5-minute `staleTime` and
   `refetchOnWindowFocus: false`; Realtime supplies liveness.
2. **Never render a whole ticket collection.** Page it (`lib/pagination/
   paginate.ts` + `components/shared/pager.tsx`, 50/page) or cap it with a
   "show more" (see `ticket-queue-list.tsx`). Before this change the agent
   list drew all 4,189 rows × 9 columns — ~37,700 cells with an SLA countdown
   recomputed per row — which froze the browser tab on every screen.
3. **Realtime `tickets` events are throttled** (`lib/realtime/throttle.ts`,
   10 s, leading edge immediate) because each one used to make every open
   browser re-download those 8.1 MB. Invalidate `ticketKeys.lists()`, never
   the whole `['tickets']` prefix — that also discards open ticket details and
   in-flight reply searches. The user's own mutations still refresh
   directly and immediately; do not route those through the throttle.
   **Superseded in part on 2026-09-25** — liveness no longer re-downloads the
   list at all; see "Keep the list current by merging changes" below.
4. **Filter and search on the server where you can.** Reply bodies already
   are (`/api/tickets/search-replies`). Ticket `description` is still shipped
   to the browser purely so a 1–2 character search can match it locally;
   moving that server-side is the next 1 MB, and is *unmeasured* as to
   whether it changes search behaviour anyone relies on — ask before doing it.
5. **Resetting page state belongs in derived state, not a `useEffect`.** The
   tickets layout has already produced one "Maximum update depth exceeded"
   crash from setState-inside-effect (see `lib/views/department-views.ts`).
   Both new list components key their paging off a filter signature computed
   during render, which cannot loop.

## Realtime does not reach the browser — do not rely on it for liveness

**MEASURED 2026-09-22** from a Jerry sandbox against the **preview** Supabase
project, using this repo's own `@supabase/supabase-js` (`node
--env-file=.env.local`). Each probe subscribed to `postgres_changes` on
`tickets`, then a service-role write touched one ticket's `updated_at`:

| Socket opened as | `subscribe()` reported | Events in 8 s |
| --- | --- | --- |
| service-role key | `SUBSCRIBED` | **1** (`UPDATE`) |
| anon key + Clerk JWT in `global.headers` (what the app does) | `SUBSCRIBED` | **0** |
| anon key + `realtime.setAuth(<service JWT>)` | `SUBSCRIBED` | **0** |
| anon key + `accessToken` option | `SUBSCRIBED` | **0** |

So replication for `tickets` **is** enabled and the database end works; a
browser-shaped connection reports a healthy channel and receives nothing.

**NOT measured, and it matters:** a real Clerk *user* JWT cannot be minted in
a Jerry sandbox, so the exact browser case is inferred from the anon probes
rather than observed. Mace can measure it properly. Treat the row above as
"an anon-key socket gets nothing", not as a proven statement about every
signed-in user.

Two things follow:

1. **`use-realtime-tickets` is best-effort, not the refresh mechanism.** It
   now calls `realtime.setAuth()` with the Clerk token and re-mints it every
   45 s (Clerk tokens are ~60 s), because the socket previously carried no
   identity at all. That is a defect removed, **not** a verified fix.
2. **`use-ticket-freshness` is what actually keeps screens current.** It
   polls one row — the newest `updated_at` the signed-in user may see — every
   30 s and on window focus, and — only when that value moves — merges the
   changed tickets into the list (`syncTicketListChanges`) and invalidates
   `ticketKeys.details()`. Measured cost of the probe: **65 bytes,
   ~270–470 ms warm**, versus 8.1 MB / ~1.4 s for the list it guards. Do not
   replace it with a plain `refetchInterval` on `useTickets()`.

## Keep the list current by merging changes, not by re-downloading it

Client report, 2026-09-25, after the freshness probe shipped: "the reload is
non-existent and when I solve a ticket, it doesn't remove them from my view."
The probe was firing; what it triggered — a full list reload — is the problem.

**MEASURED 2026-09-25** from a Jerry sandbox, **preview** Supabase project,
service-role client (`node --env-file=.env.local`), exact `useTickets()`
projection:

| Query | Rows | JSON | Time |
| --- | --- | --- | --- |
| Full list (two consecutive runs) | 4,716 | 9.6 MB | 1.7 s, then **5.5 s** |
| Changed in the last hour (`gte updated_at`) | 12 | 28 KB | 0.24 s |

**NOT measured:** the same full list as a signed-in *user* (RLS runs
`can_see_ticket` on every ticket and every embedded message) — a Clerk user
JWT cannot be minted here. It is inferred to be slower than the service-role
numbers, possibly past PostgREST's statement timeout; Mace can measure it.
Production volume is likewise unmeasured from here.

What the code does now (`hooks/use-tickets.ts`, `lib/tickets/list-cache.ts`):

1. **`useUpdateTicket` patches the cached list from the row the database
   returned** (`patchTicketInList`), so a solved ticket leaves status-filtered
   views the instant the save succeeds. It first cancels any full reload
   already in flight — that reload carries pre-change data and would land
   afterwards and undo the patch.
2. **`syncTicketListChanges`** fetches only tickets with `updated_at` ≥ the
   newest one already cached and merges them (`mergeChangedTickets`). The
   freshness probe, the Realtime throttle and `useUpdateTicket` all use it.
   It falls back to a full reload when nothing is cached, the query errors,
   or more than 200 tickets changed.
3. **Relies on every ticket-visible change touching `tickets.updated_at`.**
   The `trg_tickets_updated_at` trigger covers direct updates, and the reply
   route explicitly touches the ticket (`api/tickets/[id]/reply`). A new write
   path that changes what the list shows WITHOUT touching the ticket row
   (e.g. a `ticket_cc` insert alone) will not be picked up until the next full
   load — touch `updated_at` in it.
4. **Known limit:** a ticket that stops being visible to an employee is not
   returned by the change fetch, so it lingers until the next full load.
   Agents/admins see every ticket (017), so it cannot happen for them.
   Deletes still full-reload (Realtime `DELETE` handler).
5. Page-level `invalidateQueries(['tickets'])` calls in the ticket detail page
   (reply, notify, merge) still trigger full reloads and were left as-is;
   they are reconciliation, not what the user waits on.

### Status on reply — the rule lives in one file

`src/lib/tickets/reply-status.ts` holds both halves (`replyStatusForRole` for
what a reply carries, `shouldAutoReopen` for what the API does with it). The
composer and `POST /api/tickets/[id]/reply` both import it; they used to
state the rule separately and drifted.

- **Employees have no status control.** Their reply carries no status. Before
  2026-09-22 they were shown the full agent dropdown, which defaults to
  "Submit as Open" on a new ticket — so a requester's own follow-up moved
  their ticket out of New. That was the reported "tickets come over as open
  instead of new".
- **`new` is not an agent-waiting status.** A reply never moves a ticket out
  of New; `solved` / `pending` / `on_hold` reopen.
- **"Send and keep it solved"** (`keepStatus: true`) is the only way a
  requester can decline the reopen.

### CC: who may add, who may remove

Client decision, 2026-09-25, after a user viewing someone else's ticket could
not find the CC field: **anyone who can see a ticket may ADD a CC**;
**removing** a CC stays with agents, admins and the requester.

- Screen: `canAddCc` / `canManageCc` in `lib/permissions/policies.ts`, used by
  the ticket sidebar.
- Server: `POST /api/tickets/[id]/cc` checks `assertTicketAccess(...,
  'respond')` (was `'manage'`). Removal is a direct client delete governed by
  the `ticket_cc_delete` database policy — unchanged.
- The route now touches `tickets.updated_at` after the insert so the change
  reaches open lists (see "Keep the list current by merging changes").

### Branch managers: every listed branch counts

**Fixed 2026-09-25 (client decision "Yes, honour all branches"):**
`supabase/migrations/021_branch_managers_all_branches.sql` adds
`get_user_branch_ids()` and redefines `can_see_ticket` so the branch arm
matches ANY entry of `managed_branch_ids` (legacy `managed_branch_id` as
fallback), compared as text so a malformed entry cannot throw. The server gate
(`assert-ticket-access.ts`, `'respond'`) now uses the exported
`getManagedBranchIds` from `policies.ts`. App, server and database must keep
agreeing — change all three together. Applied to the live database by Mace on
2026-09-28 (ledger `public._migrations`, `applied_by='neo-triage'`); 001–019
were adopted into the ledger as hand-applied history. Measured by Jerry
2026-09-28 (service-role `select * from _migrations`): 20 rows, 001–019 with
`applied_by='backfill:neo-triage'`, 020 and 021 with `applied_by='neo-triage'`,
and their `git_blob_sha` equal to the committed files' blobs;
`rpc('get_user_branch_ids')` answers (null with no user claim) rather than
erroring. Mace's behavioural checks (anon reads nothing from profiles/config,
employees get no internal notes, a 5-branch manager sees all 5) are
attributed to Mace, not re-measured here. Per Mace (2026-09-29, attributed —
the control plane is not readable from a Jerry sandbox): the portal project
record now carries `supabase_project_ref=oygmgegnqenkecfsvhwt`, so new files
in `supabase/migrations/` are applied on deploy — against the live database.

**Multi-branch managers now: 2, not 3.** Measured by Jerry 2026-09-29
(service-role read of `profiles` where `has_branch_access`): 16 users with
branch access; 2 with more than one entry in `managed_branch_ids` — Regan
Hussong (5: Aldridge Processing, Aledo 3310, Builder Direct 3302, FW Chapel
Creek 3300, Little Team 3330) and Rachel Newsom (3: Johnston 3100, Legacy
8516, Mansfield 6400/6401), both also with regional access. Joseph Micheletto
now has 1 branch; his profile's `updated_at` is 2026-09-25 22:25:54Z, after
the count below was taken (most likely an edit on the admin Users screen —
inferred, not measured). Background as first observed:

The database's own visibility rule for branch managers read
only the legacy single `managed_branch_id` (002/007 migrations), while the
app's `canViewTicket` reads the newer `managed_branch_ids` array. Measured on
the **preview** database 2026-09-25 (service-role query of `profiles` where
branch or regional access is on): 16 managers, **3** of whom have more than
one branch in the array. **Corrected same day:** the effect is that those
managers simply do not see tickets from their extra branches anywhere — RLS
filters them out of `useTickets()` before the app's rule runs — not that they
see a link they cannot open. `can_see_ticket` (017) matches only
`branch_id = get_user_branch_id()`, which returns the single legacy column.
Counted on preview (creator/assignee in one of their listed branches, not
visible via honoured branch, managed region, or being creator/assignee
themselves; CC/collaborator arms not subtracted): about 10, 331 and 326
tickets hidden for the three. The admin Users screen ("Managed Branches (N
selected)") promises all N.

**Which database is that?** Measured 2026-09-25 by GET of
`https://support.sfmc.com/sign-in` and its 14 script files: the live site
ships a `pk_live_` Clerk key, while this sandbox's env has a `pk_test_` key
that appears nowhere on the live site. So the sandbox environment is not the
live one for sign-in; whether the Supabase project is also separate is NOT
measurable from here (the live Supabase URL is only in authenticated portal
chunks).

**Superseded 2026-09-28, per Mace (attributed, not measured from a Jerry
sandbox):** preview and production use the SAME Supabase project
(`oygmgegnqenkecfsvhwt`, which is the URL in this sandbox's `.env.local` —
that half checked by Jerry); only Clerk is split per environment. So every
"preview database" figure in this file is live data, any write from a
sandbox's `.env.local` is a write to production, and new files in
`supabase/migrations/` will run against production when applied on deploy.

### Search reaches every ticket the user may open, from any list

Client decision, 2026-09-25 (reported for Stephanie Johnston, a Johnston 3100
branch manager whose "Johnston Team" inbox account raises tickets — 113 on the
preview database, May–Sep 2026): My Tickets, CC'd Tickets, Branch and Region
all pass `allTickets={tickets}` (the `useTickets()` result, already limited by
RLS) to `TicketList`, so a search there looks through everything the user can
open — as agent search already did. No access is widened; the list shown
before searching is unchanged. Test: `tests/unit/tickets/ticket-list-search-scope.test.tsx`.

### "View as this user" and the route gates

View-as (`/api/users/assume`, `assumed-user-id` cookie) swaps only the
browser-side profile; `middleware.ts` still reads the signed-in ADMIN's Clerk
flags. Since 2026-09-28 admins pass the `/branch` and `/region` gates so
view-as reaches the viewed user's My Branch / My Region (it used to bounce to
`/dashboard`); the pages still gate on the viewed-as profile. Known remaining
gap, unchanged: an admin viewing as an employee can still open agent-only
pages (e.g. `/dashboard`) that the employee cannot.

### Name and logo come from Admin → Branding — never hard-code them

Client decision, 2026-10-05: every place that shows the portal's name or logo
follows the `branding_config` row (Admin → Branding). Fallback name
`DEFAULT_BRAND_NAME` lives in `src/lib/branding/brand-name.ts` — use it, do
not write "SFMC Help Desk" into new code.

- Browser tab: root `generateMetadata` (`src/app/layout.tsx`).
- Sign-in / sign-up: `src/app/(auth)/layout.tsx`. The saved logo is cream on
  transparent (checked 2026-10-05 by downloading it through the app's storage
  client), so it sits on the sidebar's dark panel there — on white it vanishes.
- Sidebar: `useBranding()` (client).
- Emails: templates write `BRAND_NAME_TOKEN` / `BRAND_HEADER_TOKEN`;
  `send()` in `lib/email/notify.ts` fills them and sets the sender's display
  name (mailbox from `EMAIL_FROM` is kept). Any new email must go through
  `send()` or call `applyEmailBranding` itself.
- Server reads use `getServerBranding()` (service role, 60 s per-instance
  cache, falls back to defaults on any error).
- Colours (client decision 2026-10-05: primary #242E38, accent #C98726 — the
  logo's gold, measured by decoding the PNG). `src/lib/branding/colors.ts`;
  `BrandTheme` in the portal layout writes `--primary` (every default
  Button / `bg-primary`) and `--brand-accent` (the highlighted sidebar item),
  server value first, then live from `useBranding()` after a save. Text on
  each is chosen for contrast (`readableTextOn`): white on the gold is ~3:1,
  so the sidebar highlight uses dark text. Do NOT map the brand accent to
  shadcn `--accent` — that is the light hover grey for menus.
- NOT following the colours (deliberately, unasked): the ~60 hard-coded
  `text-blue-*` / `bg-blue-*` classes (links, info boxes, badges) and the
  email button blue. Converting them is a separate change.
- Migration 022 swaps the saved colours from the never-chosen old defaults
  (#2563eb / #7c3aed, measured in the row 2026-10-05) to the client's; it
  matches no row once anyone saves colours, so it cannot overwrite a choice.
  Unapplied until published — not measured as applied.

### Favicon — "The SOS" mark (client-supplied 2026-11-03)

Client-supplied 512×512 JPEG, kept as the source at
`docs/brand/the-sos-favicon.jpg` (background measured as exactly #242E38 by
reading a corner pixel with sharp). Generated from it with sharp, and served
via the App Router file convention — no `metadata.icons` entry needed:
- `src/app/favicon.ico` — 16/32/48 px, PNG-in-ICO. **The embedded PNGs must be
  RGBA** (`.ensureAlpha()`): an RGB one makes Turbopack fail "The PNG is not in
  RGBA format!" and every page returns 500 (hit and fixed 2026-11-03).
- `src/app/icon.png` (512) and `src/app/apple-icon.png` (180).
Measured 2026-11-03 on the in-sandbox dev server: `/sign-in` returns 200 and
emits all three `<link rel="icon"/"apple-touch-icon">` tags. Unlike the name
and logo it is a fixed file, not an Admin → Branding setting (offered as the
default; the client sent the file without asking for the upload option); to change it, replace the source and regenerate all three.

### Email: what we TRIED is logged, not only what Resend reports

Client decision 2026-11-03 ("Yes"), after "end users are not getting emails
on ticket responses". `email_events` (016) holds only Resend webhook reports.
Measured 2026-11-03 (service-role read, shared project): types ever recorded
are delivered 63,903 · bounced 673 (last 2026-08-24) · delivery_delayed 1 —
never sent/suppressed/complained/failed. So a refused address left no row:
fpena@sfmc.com had nothing after 2026-07-23 despite 38 tickets created. Same
day, last 14 days: 1,818 reply emails expected (current creator/assignee/CC
minus author), 1,728 with a delivered "Re: [T-…]" event within 30 min.

- `email_send_log` (migration 023, service-role only): one row per attempt,
  written by `send()` in `lib/email/notify.ts` via `buildSendLogRow`
  (`lib/email/send-log.ts`, tested). outcome accepted / refused / error. Every
  email must go through `send()` — it is the only Resend call in `src/`.
- The insert is awaited (Vercel kills the function after the response) but
  can never block or fail the email.
- Admin → Email Delivery: the address lookup merges attempts with Resend's
  events; a "Send attempts" card shows 7-day counts and addresses whose latest
  attempt was refused/errored (`/api/admin/email-events?view=attempts`).
  Both degrade to "not recorded yet" until 023 is applied.
- Unapplied until published — not measured as applied. No retention: about
  10k rows/month at current volume (inferred from the 10,189 delivered in the
  30 days to 2026-11-02).

### Admin "Copy sign-in link" — getting someone in without email (2026-11-30)

Client decision ("Yes let's build it"), after kpark@sfmc.com's mail was
rejected by SFMC's inbound gateway (Proofpoint, per the client) with
`550 5.7.1 ... User email address is marked as invalid` — read by Jerry from
`email_events.payload` for the 15:52Z and 16:18Z bounces. Login codes and
invites both depend on email, so neither could reach her.

- Admin → Users, key icon on each active user → dialog → "Create link".
  `POST /api/users/sign-in-link` (admin-only) mints a Clerk sign-in token
  (single-use, 24 h, `COPIED_LINK_TTL_SECONDS`) and RETURNS the URL; nothing
  is emailed. Every mint is `console.info`-logged with admin and target.
- The link uses the host the admin is on (`requestOrigin`), not
  `NEXT_PUBLIC_APP_URL`, because that env points at the live site in the
  sandbox/preview too while the token is minted on the instance serving the
  request. `buildSignInUrl` in `lib/clerk/sign-in-link.ts` is the one URL
  builder; resend-invite uses it, create/import still inline theirs.
- NOT measured: that a ticket link signs a code-only live user straight in
  (Clerk's documented behaviour; unconfirmed on support.sfmc.com).
