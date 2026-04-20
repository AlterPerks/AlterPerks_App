# SKILL: Replicating the AlterPerks App on Another Platform

**Purpose:** Enable any AI builder (Bolt, Cursor, Replit, v0, Windsurf, Claude Code, custom Next.js team, etc.) to faithfully reproduce **AlterPerks** — a UK-focused commuter rewards & sustainability PWA — from a different source/build pipeline.

**Companion files** (in this same `/mnt/documents/` bundle):
- `database-schema.sql` — full Postgres schema (59 tables, 18 enums, 25+ functions, RLS policies, views, triggers)
- `index.css` — design tokens (HSL semantic tokens, gradients, shadows, animations)
- `tailwind.config.ts` — Tailwind v3 theme extension mapped to the tokens

---

## 1. Product summary

AlterPerks rewards UK public-transport commuters for shifting journeys off-peak, reducing crowding, and lowering CO₂. Users earn points → redeem for rewards / charity donations / prize draws / planted trees. Employers run challenges and view ESG dashboards.

**Core loops**
1. **Commit** a tomorrow journey (off-peak window) → earn bonus points
2. **Auto-log** journey via geofencing or ticket purchase → confirm shift
3. **Earn** points + carbon-saved grams + streak day → tier up
4. **Spend** points on rewards / charity / prize-draw entries / virtual or real tree planting
5. **Compete** in team/org/global challenges with leaderboards

**User personas**
- Commuter (consumer) — mobile-first PWA
- Employer admin (B2B) — desktop dashboard at `/employer/*`
- Platform admin — `/admin/*`

---

## 2. Tech stack (target-agnostic mapping)

| Layer | Original | Acceptable substitutes |
|---|---|---|
| Frontend framework | React 18 + Vite 5 + TypeScript 5 | Next.js 14 App Router, Remix, SvelteKit |
| Styling | Tailwind CSS v3 + shadcn/ui (Radix) | Tailwind v4, MUI, Mantine — keep semantic tokens |
| Routing | `react-router-dom` v6 | Next.js file-router, TanStack Router |
| State / data | `@tanstack/react-query` v5 | SWR, RTK Query |
| Forms | `react-hook-form` + `zod` | Formik + yup (avoid — keep zod) |
| Backend | Supabase (Postgres + Auth + Edge Functions + Storage + Realtime) | Any Postgres + Auth (Clerk/Auth.js) + serverless (Vercel/Cloudflare Workers) + S3 + WebSockets |
| Email | Resend (via edge function) | Postmark, SES, Mailgun |
| AI | Lovable AI Gateway (Gemini / GPT models, no API key) | OpenAI / Anthropic / Google AI directly |
| PWA | `vite-plugin-pwa` + Workbox | `next-pwa`, manual service worker |
| Animations | `framer-motion` | `motion`, CSS transitions |
| Charts | `recharts` | Chart.js, Visx |
| Maps/geo | Browser `Geolocation` + Haversine SQL function | MapBox, Google Maps |
| Analytics | client-side; no vendor lock | PostHog, Plausible |

**Frozen dependency choices (do not swap):** `zod`, `react-hook-form`, `@tanstack/react-query`, `lucide-react` icons, `date-fns`, `sonner` (toasts).

---

## 3. Routing map (must be preserved verbatim — deep links exist)

```
PUBLIC
  /                       → Landing (mobile auto-redirects to /welcome)
  /about /business /contact /careers /careers/:id /press /rewards-program

LEGAL
  /privacy /terms /cookies

AUTH (redirects if signed in)
  /welcome /auth /auth/callback

PUBLIC SHARE
  /badge/:code

ONBOARDING (auth required, onboarding NOT complete)
  /onboarding /set-commute

APP (auth + onboarding complete)
  /home /journey /impact
  /rewards /rewards/:id /my-rewards
  /profile /settings /help /my-badges
  /accessibility /nudge-settings
  /companies /company/:slug
  /challenges /challenges/:id /challenges/:id/team/:teamId
  /forest /crowding /predictions/week-ahead
  /tickets /tickets/checkout
  /prize-draws

ADMIN (admin role required)
  /admin                  → AdminLayout (nested)
    index, jobs, jobs/:jobId/applications, press,
    data-export, challenges/create, features, affiliates,
    stations/import, prize-draws

EMPLOYER (employer role + organisation_id required)
  /employer/*             → EmployerLayout (sidebar shell)
    overview, employees, teams, campaigns, analytics,
    reports, settings, billing

UTILITY (no chrome — for screenshots/marketing)
  /screenshot-dashboard /screenshot-crowding
  /screenshot-commitment /screenshot-rewards
  /logo-download
  /marketing/dashboard /marketing/crowding
  /marketing/commit /marketing/rewards
  /marketing/impact /marketing/streak

CATCH-ALL
  *                       → NotFound
```

**Route guards** (HOC pattern):
- `ProtectedRoute` — requires `isAuthenticated && profile.onboarding_completed`
- `AuthRoute` — redirects signed-in users to `/home` (or `/onboarding`)
- `OnboardingRoute` — auth required, onboarding NOT complete
- `AdminRoute` — DB-backed `has_role(user_id, 'admin')` check (never trust client storage)

Global components mounted **outside** routes so they appear on every page: `<InstallPrompt />`, `<CookieConsent />`, `<SupportChatWidget />`. Each must self-hide on `/marketing/*`, `/screenshot-*`, and `/logo-download` paths (use `useLocation`).

---

## 4. Database schema

The **full SQL** is in `database-schema.sql`. Highlights:

### Enums (18)
`app_role` (`user|admin|super_admin|employer_admin|employer_analyst|employer_viewer`), `audit_action`, `badge_type`, `carbon_milestone_type`, `challenge_creator|metric|type`, `participant_type`, `email_status|type`, …

### Critical security pattern — **roles in a separate table**
```sql
create type app_role as enum ('user','admin','moderator','super_admin', ...);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  organisation_id uuid references organisations(id),
  role app_role not null,
  unique (user_id, role, organisation_id)
);
alter table public.user_roles enable row level security;

create function has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer
set search_path = public as $$
  select exists(
    select 1 from user_roles where user_id = _user_id and role = _role
  )
$$;
```
**NEVER store roles on `profiles`** — privilege-escalation risk. All admin checks use `has_role()` or `is_org_admin()`.

### Major table groups
1. **Identity**: `profiles` (1-1 with `auth.users`), `user_roles`, `user_settings`, `user_goals`, `user_milestones`
2. **Stations & journeys**: `stations`, `journeys`, `journey_commitments`, `journey_accessibility_scores`
3. **Gamification**: `badge_definitions`, `user_badges`, `annual_certificates`, `carbon_milestones`, `leaderboard_profiles` (view), `collective_forest`, `trees`
4. **Challenges**: `challenges`, `challenge_teams`, `challenge_team_members`, `challenge_participants`, `challenge_progress`, `challenge_milestones`, `challenge_chat_messages`
5. **Org / B2B**: `organisations`, `public_organisations` (view), `business_inquiries`, employer reports/campaigns
6. **Rewards economy**: `rewards`, `redemptions`, `charity_partners`, `charity_donations`, `charity_budget` (monthly cap), `prize_draws`, `prize_draw_entries`
7. **Crowding/predictions**: `crowding_historical`, `crowding_predictions`, `external_factors`, `accessibility_alerts`, `accessibility_notification_prefs`
8. **Affiliate**: `ticketing_partners`, `affiliate_clicks`, `affiliate_conversions`, `fare_comparisons`
9. **Content / ops**: `job_postings`, `job_applications`, `contact_submissions`, `agent_knowledge`, `chat_sessions`, `support_tickets`
10. **Platform mgmt**: `feature_flags`, `feature_flag_audit`, `feature_interest`, `api_configurations`, `city_configurations`, `audit_logs`, `email_logs`, `email_templates`, `login_attempts`

### Required `SECURITY DEFINER` functions (must port verbatim — RPC contracts)
- `handle_new_user()` (trigger on `auth.users` insert → creates `profiles` row)
- `complete_onboarding(...)` — atomic profile update + goal upsert + 100 pt bonus
- `process_charity_donation(user, charity, points)` — checks budget, deducts points, returns jsonb
- `enter_prize_draw(user, draw, n)` — entry-cap + points debit
- `award_milestone_bonus(...)`, `award_survey_bonus(...)`
- `add_points_for_crowding_report(user, points)` — capped at 100 pts, self-only
- `find_nearest_station(lat, lng, max_km)` — Haversine, returns top 5
- `check_rate_limit(email, ip)` — exponential backoff for login
- `record_login_attempt(...)`, `log_audit_event(...)`
- `has_role`, `is_org_admin`, `get_user_org_role`
- `generate_team_code`, `generate_team_invite_code`, `generate_badge_code`, `generate_certificate_code`, `generate_unsubscribe_token`, `generate_slug`
- Trigger fns: `update_updated_at_column`, `set_unsubscribe_token`, `ensure_user_settings`, `audit_role_changes`, `audit_organisation_changes`

### RLS rules of thumb
- `profiles`: SELECT/UPDATE only own row. Public profile data exposed via `leaderboard_profiles` view (security_invoker, only non-PII columns).
- All `user_*` tables: `auth.uid() = user_id`.
- Org tables: `is_org_admin(auth.uid(), organisation_id)`.
- Admin-only tables (`feature_flags`, `audit_logs`, `job_applications`, `business_inquiries`, `contact_submissions`): `has_role(auth.uid(), 'admin')`.
- Use **validation triggers**, not CHECK constraints, for time-based rules (e.g. `expire_at > now()`).

### Realtime
Enable on: `messages`, `challenge_chat_messages`, `challenge_progress`, `leaderboard_profiles`, `support_tickets`.

---

## 5. Authentication

- **Email/password** (Supabase Auth) + **Google OAuth** (enabled by default unless user opts out).
- **No anonymous sign-ins.** No magic-link only.
- **Email confirmation OFF** for MVP (`enable_confirmations = false`) — user requests can flip this.
- `AuthContext.tsx` pattern:
  - `onAuthStateChange` listener set up **first**, then `getSession()` (prevents missed events).
  - Defer profile fetch with `setTimeout(..., 0)` inside the auth callback to avoid Supabase deadlock.
  - Provider exposes: `user`, `session`, `profile`, `isLoading`, `isAuthenticated`, `login`, `signup`, `logout`, `refreshProfile`.
- After login, AuthCallback decides next route: `onboarding_completed → /home`, missing stations → `/set-commute`, else `/onboarding`.
- Validation: `src/lib/validations/auth.ts` — Zod schema, password ≥ 8 chars, valid email, full-name required.

---

## 6. Edge functions (port to your serverless platform)

All in `supabase/functions/<name>/index.ts`. CORS headers required on every response. Most have `verify_jwt = false` (validate JWT in code where needed).

| Function | Trigger | Purpose |
|---|---|---|
| `send-email` | RPC | Resend wrapper. Templates: welcome, journey_reminder, points_earned, ticket_confirmation, password_reset, company_invite, weekly_summary |
| `support-chat` | RPC | Lovable AI Gateway (Gemini 2.5 Flash) chatbot, streams answers from `agent_knowledge` |
| `auto-log-ticket-journey` | Webhook | Logs a journey when ticket purchase confirmed |
| `fetch-ticket-fares` | RPC | Calls partner APIs, caches in `fare_comparisons` |
| `affiliate-conversion-webhook` | Webhook | Records partner conversions, updates `affiliate_conversions.commission_status` |
| `generate-crowding-predictions` | Cron daily | ML-style model writes 7-day forecasts |
| `collect-crowding-data` | Cron 5-min | Pulls TfL/operator data → `crowding_historical` |
| `process-crowding-alerts` | Cron 5-min | Sends push/email alerts based on `accessibility_notification_prefs` |
| `sync-external-factors` | Cron daily | Weather, sports, strikes → `external_factors` |
| `calculate-challenge-rankings` | Cron hourly | Updates `challenge_progress.current_rank` |
| `weekly-carbon-leaderboard` | Cron weekly | Snapshots leaderboards, sends summary emails |

**Required secrets:** `RESEND_API_KEY`, `OPENWEATHERMAP_API_KEY`, `LOVABLE_API_KEY` (or your AI vendor key), TfL partner key (per-deployment).

---

## 7. Design system (DO NOT use raw colour classes)

`index.css` defines the **single source of truth** for tokens (all HSL):

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222 47% 11%;
  --primary: 145 100% 32%;          /* AlterPerks Green #00A54F */
  --primary-foreground: 0 0% 100%;
  --secondary: 213 100% 27%;        /* TfL Blue #003688 */
  --accent: 192 100% 44%;           /* TfL Cyan #00B8DE */
  --muted: 210 40% 96%;
  --destructive: 0 84% 60%;
  --border: 214 32% 91%;
  --ring: 145 100% 32%;
  --radius: 0.75rem;

  /* Brand-specific */
  --brand-dark: 60 5% 11%;          /* #1D1D1B */
  --brand-gray: 220 9% 46%;         /* #6B7280 */
  --brand-light: 0 0% 96%;          /* #F5F5F5 */

  /* Gradients & shadows as tokens */
  --gradient-primary: linear-gradient(135deg, hsl(var(--primary)), hsl(145 100% 40%));
  --gradient-hero: linear-gradient(180deg, hsl(var(--primary)/0.05), transparent);
  --shadow-elegant: 0 10px 30px -10px hsl(var(--primary) / 0.3);
  --shadow-card: 0 2px 8px -2px hsl(0 0% 0% / 0.08);

  /* Tier colours: bronze/silver/gold/platinum/diamond */
  --tier-bronze: 25 75% 47%;
  --tier-silver: 0 0% 75%;
  --tier-gold: 45 100% 51%;
  --tier-platinum: 195 53% 79%;
  --tier-diamond: 187 100% 50%;
}

.dark { /* dark-mode equivalents */ }
```

`tailwind.config.ts` maps every token: `colors.primary.DEFAULT = 'hsl(var(--primary))'`, etc., plus `boxShadow.elegant`, `backgroundImage.gradient-primary`, custom `borderRadius`, `keyframes` (fade-in, slide-up, confetti, ring-pulse).

**Rules:**
- Components reference tokens only: `bg-primary text-primary-foreground`, `shadow-elegant`, `bg-gradient-primary`. **Never** `bg-[#00A54F]` or `text-white`.
- Use `cva` (`class-variance-authority`) for component variants. Example button variants: `default | premium | outline | ghost | destructive | link`.
- All animations are CSS keyframes registered in tailwind config.

### Bottom-tab nav (mobile)
5 tabs: Home, Journey, Points, Rewards, Profile. Fixed bottom, safe-area inset, active state uses `--primary`. Defined in `src/components/commuter/BottomNav.tsx`.

### Employer layout
Desktop sidebar shell (`SidebarProvider` from shadcn). Sticky header with mobile trigger, "Back to App" button. Hides for unauth / non-employer users with friendly access-denied panel.

---

## 8. Feature catalogue (port priority order)

### Tier 1 — MVP (must work before launch)
1. Auth + onboarding (email/Google, set commute, complete profile)
2. Home dashboard (CommuterHome.tsx) — quick stats, today's commute, streak, points
3. Journey commit + log (geofence-based or manual) — `/journey`
4. Points + tier system + leaderboard — `/impact`
5. Rewards catalogue + redemption flow — `/rewards`, `/rewards/:id`, `/my-rewards`
6. Profile + settings — `/profile`, `/settings`
7. PWA install prompt + service worker
8. Cookie consent + legal pages

### Tier 2 — Engagement
9. Badges (earn, view, share) — `/my-badges`, `/badge/:code` (public OG-image route)
10. Annual carbon certificate (PDF export via `html2canvas`)
11. Challenges (org & global) + team chat (Realtime)
12. Charity donations (with monthly budget cap RPC)
13. Prize draws (entry-cap RPC)
14. Forest (virtual + real tree planting)

### Tier 3 — Predictive / accessibility
15. Crowding forecast heatmap — `/crowding`
16. Week-ahead predictions — `/predictions/week-ahead`
17. Accessibility alerts + daily briefing
18. Encouragement nudges + personalised survey

### Tier 4 — B2B / Admin
19. Companies directory + org profile pages
20. Employer dashboard (overview, employees, teams, campaigns, analytics, reports, billing, settings)
21. Admin dashboard (jobs, press, data export, feature flags, affiliates, station import, prize-draws admin, create-challenge wizard)
22. Audit log viewer + MFA setup for employer admins

### Tier 5 — Monetisation
23. Ticket booking flow (multi-step: SelectFare → Confirm → Payment → Confirmation) with affiliate tracking
24. Fare comparison cards
25. Affiliate click + conversion tracking

### Feature gating
`feature_flags` table + `useFeatureFlag(key)` hook + `<FeatureGate flag="x">` wrapper. Supports: globally on/off, beta-user list, beta percentage, dependency on other flags, fallback message + CTA. All toggles audited in `feature_flag_audit`.

---

## 9. PWA / mobile

`vite-plugin-pwa` config (port to `next-pwa` if Next.js):
- `registerType: 'autoUpdate'`
- Manifest: name "AlterPerks", theme `#1a365d`, background `#f7fafc`, standalone, portrait, `start_url: '/'`
- Icons: 192, 512, 512 maskable
- Workbox: cache `js,css,html,ico,png,svg,woff2`, max 5 MiB; runtime cache for Google Fonts (CacheFirst, 1 year)
- Detect mobile UA → home redirect to `/welcome`

---

## 10. SEO / accessibility

- React-Helmet-Async on every page: title <60 chars w/ keyword, description <160, canonical, JSON-LD (`Organization`, `WebSite`, `JobPosting`, `BreadcrumbList`).
- Single `<h1>` per page, semantic landmarks, `aria-*` on all interactive elements.
- Alt text on every image. Lazy-load images.
- All colour pairs WCAG AA compliant in both light & dark modes.

---

## 11. Replication checklist

```
□ Provision Postgres (Supabase / Neon / RDS)
□ Run database-schema.sql (creates enums → tables → functions → triggers → RLS → views)
□ Enable Realtime on the 5 listed tables
□ Configure Auth: email+password, Google OAuth, no anon sign-in, email confirm OFF (MVP)
□ Create storage bucket: 'resumes' (private)
□ Set secrets: RESEND_API_KEY, OPENWEATHERMAP_API_KEY, AI vendor key, TfL key
□ Port 11 edge functions (CORS on every response, validate JWT in code)
□ Schedule cron triggers (5-min, hourly, daily, weekly as listed)
□ Scaffold frontend (React 18 + Vite + TS, or Next.js)
□ Install fixed deps: zod, react-hook-form, @tanstack/react-query, lucide-react, date-fns, sonner, framer-motion, recharts, html2canvas
□ Drop in index.css + tailwind.config.ts (tokens are the design contract)
□ Implement shadcn/ui primitives (or equivalent variants via cva)
□ Build AuthContext with the listener-first pattern
□ Build route tree exactly as listed in §3 (deep links must match)
□ Build features in priority order §8
□ Add PWA manifest + service worker
□ Add CookieConsent + InstallPrompt + SupportChatWidget (hide on /marketing/* and /screenshot-*)
□ Set up custom domain + publish
```

---

## 12. Non-negotiables (review before shipping)

1. Roles in **separate table** with `has_role()` security-definer fn. No client-side admin checks.
2. RLS enabled on every public table. Default-deny.
3. Validation triggers (not CHECK) for time-based rules.
4. Never modify Supabase reserved schemas (`auth`, `storage`, `realtime`, `vault`, `supabase_functions`).
5. Use semantic design tokens — no raw hex / Tailwind colour classes in components.
6. Auth listener registered **before** `getSession()`; profile fetch deferred via `setTimeout`.
7. Edge-function input validated with Zod, return 400 with field errors on failure.
8. Rate limiting on login (`check_rate_limit`) — exponential backoff after 3 fails, lockout after 10.
9. Audit logging on role/org/critical mutations (`log_audit_event`).
10. Charity donations + prize-draw entries + crowding-report points all flow through SECURITY DEFINER RPCs that enforce caps and self-only writes.

---

**Bundle contents (this folder):**
- `SKILL_alterperks_migration.md` — this document
- `database-schema.sql` — full Postgres schema (91 KB)
- `index.css` — complete design tokens (19 KB)
- `tailwind.config.ts` — Tailwind theme extension (9 KB)

Hand all four files to the receiving builder. They contain everything needed to recreate AlterPerks structure-faithfully on any modern web stack.
