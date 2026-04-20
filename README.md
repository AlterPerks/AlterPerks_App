# AlterPerks

> Earn rewards. Beat the rush. Save the planet.

AlterPerks is a rewards app for London commuters — travel the tube off-peak and
earn points redeemable at Costa, Pret, Greggs, PureGym, Vue Cinema and more.

This repository contains:
- 📱 **[Native mobile app](app/)** — Expo SDK 52 + React Native 0.76 + TypeScript
- 🗄️ **[Supabase migrations](supabase/migrations/)** — Postgres schema, RLS, functions, seeds
- 🌐 **[Website](docs/)** — alterperks.com landing + legal pages (GitHub Pages)
- 📘 **Skill documents** — instruction files for future build sessions

## Quick start

```bash
# 1. Install
npm install --legacy-peer-deps

# 2. Apply Supabase migrations (requires .env.local with PAT)
node scripts/apply-migrations.mjs

# 3. Seed London tube stations from TfL
node scripts/seed-stations.mjs

# 4. Generate brand assets (requires Python + Pillow)
python scripts/generate_assets.py

# 5. Run on a connected Android device
npx expo run:android

# Or build a standalone release APK
npx expo run:android --variant release --no-install
```

## Environment

Copy `.env.example` → `.env` and fill in:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- `EXPO_PUBLIC_TFL_API_KEY` *(optional)*

Secrets (never commit) go in `.env.local`:
- `SUPABASE_ACCESS_TOKEN` — Personal Access Token for Management API
- `SUPABASE_PROJECT_REF`
- `SENTRY_AUTH_TOKEN`

## Architecture

| Layer | Choice |
|---|---|
| Framework | React Native 0.76 via Expo SDK 52 |
| Routing | Expo Router 4 (file-based) |
| Backend | Supabase (Postgres 15 + Auth + RLS) |
| State | Zustand (local) + TanStack Query (server) |
| Styling | NativeWind (Tailwind for RN) |
| Forms | react-hook-form + zod |
| Lists | `@shopify/flash-list` |
| Images | `expo-image` (memory-disk cached) |
| Animations | `react-native-reanimated` |

## Skill documents

The [SKILL-*.md](./) files in the repo root are instruction documents for
Claude Code sessions. Each one describes a focused capability and can be
invoked in a new session with `Run @SKILL-NAME.md`.

| Skill | Purpose |
|---|---|
| [ALTERPERKS-REACT-NATIVE-SKILL.md](ALTERPERKS-REACT-NATIVE-SKILL.md) | Original end-to-end build brief |
| [SKILL-SUPABASE-HEALTHCHECK.md](SKILL-SUPABASE-HEALTHCHECK.md) | Verify DB state, RLS, triggers, seed data |
| [SKILL-ADMIN-PORTAL.md](SKILL-ADMIN-PORTAL.md) | Web-only admin at `/admin/*` with drill-down |
| [SKILL-UIUX-UPGRADE.md](SKILL-UIUX-UPGRADE.md) | World-class UX pass — typography, motion, haptics, dark mode |
| [SKILL-SPEED-UPGRADE.md](SKILL-SPEED-UPGRADE.md) | Bundle, query, render, and APK-size optimizations |
| [SKILL-EMAIL-TEMPLATES.md](SKILL-EMAIL-TEMPLATES.md) | 11 branded Supabase auth/security emails |
| [SKILL-PHASE-A-FOUNDATION.md](SKILL-PHASE-A-FOUNDATION.md) | Roles, tiers, onboarding, impact, badge engine |
| [SKILL-PHASE-B-ENGAGEMENT.md](SKILL-PHASE-B-ENGAGEMENT.md) | Challenges, charity, forest, predictions, certificates |
| [SKILL-PHASE-C-MONETIZATION.md](SKILL-PHASE-C-MONETIZATION.md) | Prize draws, tickets, geofence auto-log, AI chat |
| [SKILL-PHASE-D-NATIVE-ADMIN.md](SKILL-PHASE-D-NATIVE-ADMIN.md) | Native admin panel, feature flags, MFA, rate limiting |

See [GAP-ANALYSIS.md](GAP-ANALYSIS.md) for scope vs the original Lovable design.

## Deployment

### Mobile app (Android)

Development build via EAS:
```bash
eas build --profile development --platform android
```

Local release APK via Gradle:
```bash
cd android && ./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

### Website (alterperks.com)

The `docs/` directory is configured for GitHub Pages with a custom domain.

1. Repo → Settings → Pages → Source: `main` branch, `/docs` folder
2. Custom domain: `alterperks.com` (DNS points to GitHub Pages IPs)
3. Enforce HTTPS: ✓

## Licence

© AlterPerks Limited. All rights reserved.
