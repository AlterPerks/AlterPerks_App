# AlterPerks · Gap Analysis vs Original Lovable Design

Comparison of current Expo/RN implementation against `SKILL_alterperks_migration.md`.

---

## Headline numbers

| Dimension | Original (Lovable) | Current (Expo RN) | Coverage |
|---|---|---|---|
| Database tables | 59 | 13 | **22%** |
| SECURITY DEFINER functions | 25+ | 3 | **12%** |
| Edge functions | 11 | 0 | **0%** |
| Routes / screens | 70+ | 16 | **23%** |
| Feature tiers delivered | 5 tiers (25 features) | Partial Tier 1 | **~35%** |

**Verdict**: we built a functional commuter-rewards **mobile MVP** — auth, commit-journey, earn points, redeem rewards, see crowding. Everything beyond the core loop (B2B, challenges, predictions, charity, prize draws, ticketing, AI chatbot, admin/employer portals) is missing.

---

## Section-by-section comparison

### §1 Core loops — 2/5 delivered

| Core loop | Status |
|---|---|
| Commit off-peak journey → earn bonus | ✅ built |
| Auto-log via geofencing or ticket purchase | ❌ missing — manual only |
| Earn points + CO2 + streak → tier up | ⚠️ points + CO2 + streak ✓, **tiers missing** |
| Spend on rewards / charity / prize / trees | ⚠️ rewards ✓, **charity/prize/trees missing** |
| Compete in team/org/global challenges + leaderboards | ❌ missing — `challenges` table seeded but no UI |

### §3 Routes — 23% coverage

**Built**: `/welcome`, `/login`, `/register`, `/forgot-password`, `/(tabs)/{index,crowding,rewards,profile}`, `/(stack)/journey/{plan,commit,active}`, `/(stack)/reward/:id`, `/(stack)/redemption/:id`, `/(stack)/badges`, `/(stack)/history`, `/(stack)/settings/{index,notifications,commute,account}`

**Missing** (grouped):

| Group | Missing routes |
|---|---|
| Public marketing site | `/`, `/about`, `/business`, `/contact`, `/careers`, `/careers/:id`, `/press`, `/rewards-program` |
| Legal | `/privacy`, `/terms`, `/cookies` |
| Onboarding | `/onboarding`, `/set-commute` |
| App | `/impact`, `/my-rewards`, `/help`, `/accessibility`, `/nudge-settings` |
| Social/sharing | `/badge/:code` (public OG-image route) |
| B2B directory | `/companies`, `/company/:slug` |
| Challenges | `/challenges`, `/challenges/:id`, `/challenges/:id/team/:teamId` |
| Predictive | `/crowding` (as standalone route), `/predictions/week-ahead` |
| Economy | `/forest`, `/tickets`, `/tickets/checkout`, `/prize-draws` |
| Admin | 12 admin sub-routes |
| Employer | 8 employer sub-routes |
| Utility | `/screenshot-*`, `/marketing/*`, `/logo-download` |

### §4 Database — 22% of tables

**Built** (13): `profiles`, `stations`, `journeys`, `partners`, `rewards`, `redemptions`, `points_transactions`, `badges`, `user_badges`, `challenges`, `user_challenges`, `push_tokens`, `notifications`.

**Missing** (46):

| Category | Missing tables |
|---|---|
| Identity & settings | `user_roles` (role-based — **critical security gap**), `user_settings`, `user_goals`, `user_milestones` |
| Journeys (extended) | `journey_commitments` (separate from journeys), `journey_accessibility_scores` |
| Gamification | `badge_definitions` (vs our flat `badges`), `annual_certificates`, `carbon_milestones`, `leaderboard_profiles` view, `collective_forest`, `trees` |
| Challenges ecosystem | `challenge_teams`, `challenge_team_members`, `challenge_participants`, `challenge_progress`, `challenge_milestones`, `challenge_chat_messages` |
| B2B | `organisations`, `public_organisations` view, `business_inquiries`, employer reports/campaigns |
| Economy | `charity_partners`, `charity_donations`, `charity_budget`, `prize_draws`, `prize_draw_entries` |
| Crowding/predictions | `crowding_historical`, `crowding_predictions`, `external_factors`, `accessibility_alerts`, `accessibility_notification_prefs` |
| Affiliate/ticketing | `ticketing_partners`, `affiliate_clicks`, `affiliate_conversions`, `fare_comparisons` |
| Content/ops | `job_postings`, `job_applications`, `contact_submissions`, `agent_knowledge`, `chat_sessions`, `support_tickets` |
| Platform mgmt | `feature_flags`, `feature_flag_audit`, `feature_interest`, `api_configurations`, `city_configurations`, `audit_logs`, `email_logs`, `email_templates`, `login_attempts` |

### §4 SECURITY DEFINER functions — 3 of 25+

**Built**: `handle_new_user`, `update_user_streak`, `set_updated_at`.

**Missing** (critical business logic that enforces caps / budgets / integrity):

- `complete_onboarding(...)` — atomic profile update + 100pt signup bonus
- `process_charity_donation(user, charity, pts)` — monthly budget enforcement
- `enter_prize_draw(user, draw, n)` — entry cap enforcement
- `award_milestone_bonus(...)`, `award_survey_bonus(...)`
- `add_points_for_crowding_report(user, pts)` — 100-pt daily cap, self-only
- `find_nearest_station(lat, lng)` — **Haversine distance RPC we need for geofencing**
- `check_rate_limit(email, ip)` — exponential backoff
- `record_login_attempt(...)`, `log_audit_event(...)`
- `has_role(user, role)`, `is_org_admin(user, org)`, `get_user_org_role(...)` — **the entire role system**
- Code generators: `generate_team_code`, `generate_team_invite_code`, `generate_badge_code`, `generate_certificate_code`, `generate_unsubscribe_token`, `generate_slug`

### §6 Edge functions — 0 of 11

All missing. Highest-impact ones for user-facing product:

| Function | Why it matters |
|---|---|
| `send-email` | Branded emails to users (welcome, earned, reminders, weekly summary) via Resend |
| `support-chat` | AI chatbot answering FAQs, grounded in `agent_knowledge` |
| `auto-log-ticket-journey` | **The "Auto-log" core loop** — webhook from ticket partner auto-credits journey |
| `generate-crowding-predictions` | Powers the `/predictions/week-ahead` screen |
| `collect-crowding-data` | Pulls TfL data every 5 min into `crowding_historical` |
| `process-crowding-alerts` | Sends push/email when user's commute is predicted busy |
| `sync-external-factors` | Weather/sports/strikes correlate to crowding |
| `calculate-challenge-rankings` | Hourly leaderboard updates |
| `weekly-carbon-leaderboard` | Weekly snapshot + email summary |
| `fetch-ticket-fares` | Live fare comparison across partners |
| `affiliate-conversion-webhook` | Attribution for ticket-partner commissions |

### §7 Design system — semantic tokens partial

| Token category | Original | Current |
|---|---|---|
| Color token format | HSL (`145 100% 32%`) | Hex (`#00A54F`) |
| Semantic wrappers | `--primary`, `--foreground`, etc. | Tailwind named colors (`primary`, `dark`) |
| Gradient tokens | `--gradient-primary`, `--gradient-hero` | ❌ missing |
| Shadow tokens | `--shadow-elegant`, `--shadow-card` | ⚠️ inline in Card component only |
| Tier color system | bronze / silver / gold / platinum / diamond | ❌ missing — no tier feature at all |
| Radius scale | `--radius` base + multipliers | Tailwind defaults + `2xl`, `3xl`, `pill` |
| Dark mode | ✅ specified | ❌ not implemented |

HSL is the superior format (enables hue rotations + opacity math via `hsl(var(--primary) / 0.5)`). Worth a migration.

### §7 Bottom nav — 4 tabs vs 5

| Position | Original | Current |
|---|---|---|
| 1 | Home | Home |
| 2 | Journey | Crowding ← moved |
| 3 | Points | — ← missing |
| 4 | Rewards | Rewards |
| 5 | Profile | Profile |

We're missing dedicated **Journey** and **Points** tabs. The `/impact` screen (points + leaderboard + CO2 breakdown) doesn't exist — it's folded into the dashboard card.

### §8 Feature tier coverage

| Tier | Feature | Status |
|---|---|---|
| **Tier 1 — MVP** | Auth + onboarding | ⚠️ auth only, no onboarding screens |
| | Home dashboard | ✅ |
| | Journey commit + log | ⚠️ commit only, no auto-log |
| | Points + tier system + leaderboard | ⚠️ points only, no tiers, no leaderboard |
| | Rewards catalogue + redemption | ✅ |
| | Profile + settings | ✅ |
| | PWA install prompt + SW | ❌ N/A (native) |
| | Cookie consent + legal | ❌ N/A (native) |
| **Tier 2 — Engagement** | Badges (earn/view/share) | ⚠️ list only, no earning engine, no share |
| | Annual carbon certificate (PDF) | ❌ |
| | Challenges + team chat (Realtime) | ❌ |
| | Charity donations | ❌ |
| | Prize draws | ❌ |
| | Forest (virtual + real tree planting) | ❌ |
| **Tier 3 — Predictive** | Crowding forecast heatmap | ⚠️ live status only, no forecast |
| | Week-ahead predictions | ❌ |
| | Accessibility alerts | ❌ |
| | Encouragement nudges + survey | ❌ |
| **Tier 4 — B2B / Admin** | Companies directory + org profiles | ❌ |
| | Employer dashboard (8 screens) | ❌ |
| | Admin dashboard (12 screens) | ⚠️ skill doc drafted, not built |
| | Audit log + MFA | ❌ |
| **Tier 5 — Monetisation** | Ticket booking flow | ❌ |
| | Fare comparison | ❌ |
| | Affiliate click + conversion tracking | ❌ |

### §12 Non-negotiables — 4 of 10 satisfied

| # | Non-negotiable | Status |
|---|---|---|
| 1 | Roles in separate table + `has_role()` | ❌ using hardcoded admin email |
| 2 | RLS enabled on every public table | ✅ |
| 3 | Validation triggers (not CHECK) for time rules | ❌ using CHECK constraints |
| 4 | Never touch Supabase reserved schemas | ✅ |
| 5 | Semantic design tokens (no raw hex) | ⚠️ mostly, but hex used in some components |
| 6 | Auth listener-first, defer profile fetch | ✅ |
| 7 | Edge-function Zod validation | ❌ N/A (no edge functions) |
| 8 | Rate limit login (`check_rate_limit`) | ❌ relying on Supabase's built-in only |
| 9 | Audit logging on critical mutations | ❌ no audit table |
| 10 | Caps enforced via SECURITY DEFINER RPCs | ❌ (features don't exist) |

---

## Intentional differences (not gaps)

These aren't gaps — they're deliberate choices driven by the pivot from PWA to native Android:

| Item | Why it's different |
|---|---|
| PWA config / service worker | We're native, not web |
| Next.js / Vite / React Router | Expo Router for native-first |
| shadcn/ui + Radix | Not applicable on native — built custom primitives |
| Cookie consent banner | No cookies on native |
| SEO / OG meta / JSON-LD | Shared `/badge/:code` page still needs a web counterpart eventually |
| InstallPrompt component | No install on native (user installs APK) |

We'd still want a **marketing/landing web site** eventually, but that's a separate deployment. The current admin-portal skill already covers web output for `/admin/*` only.

---

## Recommended priorities (if you want to close the gap)

### Phase A — essential missing primitives (2-3 sessions)

1. **Role system migration** — `user_roles` + `has_role()` replacing hardcoded admin email. Required before shipping B2B.
2. **Onboarding flow** — `/onboarding`, `/set-commute` screens + `complete_onboarding()` RPC + `onboarding_completed_at` column.
3. **Tier system** — add `tier` enum + thresholds; show it on profile and dashboard.
4. **Impact/leaderboard screen** — dedicated `/impact` tab; `leaderboard_profiles` view.
5. **Badge earning engine** — background function that runs after each journey to award badges.

### Phase B — value-add loops (3-4 sessions)

6. **Challenges UI** — list, detail, team chat (Supabase Realtime).
7. **Charity donations** — partner list + `process_charity_donation()` RPC + monthly budget.
8. **Forest / tree planting** — virtual tree on every N points, collective forest visual.
9. **Week-ahead predictions** — `/predictions/week-ahead` screen + `generate-crowding-predictions` edge function.
10. **Annual carbon certificate** — PDF export via `html2canvas` on web, `expo-print` on native.

### Phase C — monetization & scale (3-4 sessions)

11. **Prize draws** — with entry-cap RPC.
12. **Ticket booking + fare comparison** — `fetch-ticket-fares` edge function, checkout flow.
13. **Auto-log via geofence / ticket** — the big one — uses `find_nearest_station()` Haversine RPC.
14. **Support chat widget** + `agent_knowledge` + AI edge function.

### Phase D — B2B (significant scope)

15. **Organisations, employer dashboard, employees/teams/campaigns/analytics/reports/billing**.
16. **Admin portal** (already drafted in `SKILL-ADMIN-PORTAL.md`).
17. **Audit log + MFA** for privileged roles.

---

## One honest observation

The original design is a **product with five major surfaces**: consumer app, employer dashboard, admin console, marketing site, PWA. We built the first one reasonably, nothing of the other four. If AlterPerks needs only the consumer mobile app — we're well positioned. If it needs the B2B monetisation surface and admin tooling, we're 20% of the way there.

The four skill docs I just drafted (`SKILL-SUPABASE-HEALTHCHECK.md`, `SKILL-ADMIN-PORTAL.md`, `SKILL-UIUX-UPGRADE.md`, `SKILL-SPEED-UPGRADE.md`) each close some of these gaps when executed. They don't yet cover: challenges, charity, forest, predictions, ticketing, employer dashboard, marketing site, tiers, leaderboard, onboarding, role system, edge functions. Those are net-new skill docs to write when you're ready.
